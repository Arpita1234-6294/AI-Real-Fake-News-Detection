
import sys
import json
import os
import re
import joblib
import numpy as np
import shap

base_dir = os.path.dirname(os.path.abspath(__file__))

model = joblib.load(
    os.path.join(base_dir, "fake_news_model.pkl")
)

vectorizer = joblib.load(
    os.path.join(base_dir, "tfidf_vectorizer.pkl")
)

def clean_text(text):
    text = text.lower()
    text = re.sub(r"http\S+|www\S+", "", text)
    text = re.sub(r"[^a-z\s]", "", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text

if len(sys.argv) < 2:
    print(json.dumps({"error": "Please provide news text."}))
    sys.exit(1)

news_text = sys.argv[1]

if not news_text.strip():
    print(json.dumps({"error": "News text cannot be empty."}))
    sys.exit(1)

cleaned_news = clean_text(news_text)

if not cleaned_news:
    print(json.dumps({"error": "No valid text found."}))
    sys.exit(1)

news_vector = vectorizer.transform([cleaned_news])

probabilities = model.predict_proba(news_vector)[0]

predicted_class = model.classes_[np.argmax(probabilities)]

confidence_score = round(float(np.max(probabilities)) * 100, 2)

# SHAP explanation
background_texts = [
    "government announced education policy",
    "scientists discovered new technology",
    "official department released information"
]

background = vectorizer.transform(background_texts)

explainer = shap.LinearExplainer(model, background)

shap_values = explainer(news_vector)

# Logistic Regression binary SHAP values explain model.classes_[1]
values = shap_values.values[0]

feature_names = vectorizer.get_feature_names_out()

fake_support = []
real_support = []

for index, value in enumerate(values):

    if value == 0:
        continue

    item = {
        "word": feature_names[index],
        "contribution": round(float(abs(value)), 5)
    }

    if value > 0:
        real_support.append(item)
    else:
        fake_support.append(item)

fake_support.sort(
    key=lambda x: x["contribution"],
    reverse=True
)

real_support.sort(
    key=lambda x: x["contribution"],
    reverse=True
)

output = {
    "prediction": str(predicted_class),
    "confidenceScore": confidence_score,
    "explanation": {
        "fakeSupportingWords": fake_support[:5],
        "realSupportingWords": real_support[:5]
    }
}

print(json.dumps(output))

