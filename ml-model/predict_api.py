import sys
import json
import os
import re
import joblib
import numpy as np

base_dir = os.path.dirname(os.path.abspath(__file__))
model_path = os.path.join(base_dir, "fake_news_model.pkl")
vec_path = os.path.join(base_dir, "tfidf_vectorizer.pkl")

model = joblib.load(model_path)
vectorizer = joblib.load(vec_path)

feature_names = np.array(vectorizer.get_feature_names_out())
model_coef = model.coef_[0]

def clean_text(text):
    if not text:
        return ""
    text = str(text).lower()
    text = re.sub(r"http\S+|www\S+", "", text)
    text = re.sub(r"[^a-z\s]", "", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text

def extract_explanations(vector, top_k=6):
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

def main():
    news_text = ""
    news_title = ""

    if len(sys.argv) > 1:
        arg_val = sys.argv[1].strip()
        # Check if first argument is a JSON string
        if arg_val.startswith("{") and arg_val.endswith("}"):
            try:
                parsed = json.loads(arg_val)
                news_text = parsed.get("text") or parsed.get("news") or parsed.get("content") or ""
                news_title = parsed.get("title") or ""
            except Exception:
                news_text = arg_val
        else:
            news_text = arg_val
            if len(sys.argv) > 2:
                news_title = sys.argv[2].strip()
    else:
        # Check stdin
        if not sys.stdin.isatty():
            try:
                stdin_data = sys.stdin.read().strip()
                if stdin_data.startswith("{"):
                    parsed = json.loads(stdin_data)
                    news_text = parsed.get("text") or parsed.get("news") or ""
                    news_title = parsed.get("title") or ""
                else:
                    news_text = stdin_data
            except Exception:
                pass

    if not news_text.strip() and not news_title.strip():
        print(json.dumps({"error": "Please provide news text."}))
        sys.exit(1)

    cleaned = f"{clean_text(news_title)} {clean_text(news_text)}".strip()
    if not cleaned:
        print(json.dumps({"error": "No valid text found after cleaning."}))
        sys.exit(1)

    vector = vectorizer.transform([cleaned])

    # Compute raw logit z = x * w^T + b
    logit = float(np.dot(vector.toarray(), model.coef_.T)[0][0] + model.intercept_[0])

    # Compute calibrated probabilities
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

    explanations = extract_explanations(vector)

    output = {
        "verdict": verdict,
        "prediction": verdict,
        "label": verdict,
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
            "summary": f"Classified as {verdict} with {confidence}% confidence (Logit: {round(logit, 3)}).",
            "fakeSupportingWords": explanations["fakeSupportingWords"],
            "realSupportingWords": explanations["realSupportingWords"],
            "influentialTokens": explanations["influentialTokens"]
        },
        "influential_tokens": explanations["influentialTokens"],
        "verificationSource": "AI Semantic Credibility Model"
    }

    print(json.dumps(output))

if __name__ == "__main__":
    main()
