import os
import re
import joblib
import numpy as np
from flask import Flask, request, jsonify

app = Flask(__name__)

base_dir = os.path.dirname(os.path.abspath(__file__))
model_path = os.path.join(base_dir, "fake_news_model.pkl")
vectorizer_path = os.path.join(base_dir, "tfidf_vectorizer.pkl")

# Load trained Scikit-learn Logistic Regression model and TF-IDF Vectorizer
print(f"[ML Service] Loading model artifacts from {base_dir}...")
model = joblib.load(model_path)
vectorizer = joblib.load(vectorizer_path)
print(f"[ML Service] Loaded model with classes: {model.classes_}, vocab size: {len(vectorizer.vocabulary_)}")

feature_names = np.array(vectorizer.get_feature_names_out())
model_coef = model.coef_[0]  # classes_[1] = 'REAL', classes_[0] = 'FAKE'
model_intercept = model.intercept_[0]

def clean_text(text):
    """
    Standard text normalization matching the training preprocessing pipeline.
    """
    if not text:
        return ""
    text = str(text).lower()
    text = re.sub(r"http\S+|www\S+", "", text)
    text = re.sub(r"[^a-z\s]", "", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text

def extract_explanations(vector, top_k=6):
    """
    Computes exact linear feature attribution scores for Logistic Regression.
    c_i = x_i * w_i
    c_i > 0 supports 'REAL' (classes_[1]), c_i < 0 supports 'FAKE' (classes_[0]).
    """
    coo = vector.tocoo()
    if coo.nnz == 0:
        return {"fakeSupportingWords": [], "realSupportingWords": [], "influentialTokens": []}

    indices = coo.col
    values = coo.data
    weights = model_coef[indices]
    contributions = values * weights

    fake_items = []
    real_items = []
    influential = []

    for idx, c in zip(indices, contributions):
        word = str(feature_names[idx])
        contrib = float(c)
        abs_contrib = round(abs(contrib), 4)

        item = {"word": word, "score": abs_contrib, "contribution": abs_contrib}

        if contrib < -0.01:
            fake_items.append({"word": word, "contribution": abs_contrib, "score": abs_contrib})
        elif contrib > 0.01:
            real_items.append({"word": word, "contribution": abs_contrib, "score": abs_contrib})

        influential.append(item)

    fake_items.sort(key=lambda x: x["contribution"], reverse=True)
    real_items.sort(key=lambda x: x["contribution"], reverse=True)
    influential.sort(key=lambda x: x["score"], reverse=True)

    return {
        "fakeSupportingWords": fake_items[:top_k],
        "realSupportingWords": real_items[:top_k],
        "influentialTokens": influential[:top_k * 2],
    }

@app.route("/", methods=["GET"])
@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "healthy",
        "service": "Fake News & Misinformation ML Microservice",
        "modelType": "Calibrated TF-IDF + LogisticRegression",
        "classes": list(model.classes_),
        "vocabularySize": len(vectorizer.vocabulary_),
        "intercept": float(model.intercept_[0])
    })

@app.route("/predict", methods=["POST"])
def predict():
    data = request.get_json(silent=True) or {}

    news_text = data.get("text") or data.get("news") or data.get("content") or ""
    news_title = data.get("title") or ""

    if not news_text.strip() and not news_title.strip():
        return jsonify({
            "error": "Please provide news content in 'text' or 'news' field."
        }), 400

    # Clean and combine title and text as done in model training
    cleaned_title = clean_text(news_title)
    cleaned_text = clean_text(news_text)
    combined = f"{cleaned_title} {cleaned_text}".strip()

    if not combined:
        return jsonify({
            "error": "Text contains no valid alphabetical tokens after normalization."
        }), 400

    # Transform using trained TF-IDF vectorizer
    vector = vectorizer.transform([combined])

    # Compute raw log-odds logit z = x * w^T + b
    logit = float(np.dot(vector.toarray(), model.coef_.T)[0][0] + model.intercept_[0])

    # Apply calibrated Sigmoid probability mapping:
    # classes_[0] = 'FAKE', classes_[1] = 'REAL'
    real_prob = float(1.0 / (1.0 + np.exp(-logit)))
    fake_prob = float(1.0 - real_prob)

    # Strict binary decision boundary (0.50 threshold via argmax / sigmoid):
    # No intermediate threshold buffers or 'Uncertain / Suspicious' labels.
    if real_prob >= fake_prob:
        verdict = "Real"
        confidence = round(real_prob * 100, 2)
    else:
        verdict = "Fake"
        confidence = round(fake_prob * 100, 2)

    prediction_label = verdict
    confidence_score = confidence

    explanations = extract_explanations(vector)

    print(f"[ML Inference Log] Logit: {logit:.4f} | P(Real): {real_prob:.4f} | P(Fake): {fake_prob:.4f} | Verdict: {verdict} ({confidence}%)")

    summary = (
        f"Calibrated probability analysis evaluated content as {verdict} with {confidence}% confidence "
        f"(P(Real)={round(real_prob, 3)}, P(Fake)={round(fake_prob, 3)}, Logit={round(logit, 3)})."
    )

    return jsonify({
        "verdict": verdict,
        "label": verdict,
        "prediction": verdict,
        "rawLogit": round(logit, 4),
        "rawLogits": {
            "real": round(logit, 4),
            "fake": round(-logit, 4)
        },
        "confidence": confidence,
        "confidenceScore": confidence,
        "probabilities": {
            "real": round(real_prob, 4),
            "fake": round(fake_prob, 4)
        },
        "explanation": {
            "summary": summary,
            "fakeSupportingWords": explanations["fakeSupportingWords"],
            "realSupportingWords": explanations["realSupportingWords"],
            "influentialTokens": explanations["influentialTokens"],
        },
        "influential_tokens": explanations["influentialTokens"],
        "verificationSource": "AI Semantic Credibility Model"
    })

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    print(f"[ML Service] Starting Flask ML service on port {port}...")
    app.run(host="0.0.0.0", port=port, debug=False)
