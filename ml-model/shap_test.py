
import joblib
import shap
import re
import os

# Load trained model
base_dir = os.path.dirname(os.path.abspath(__file__))

model = joblib.load(
    os.path.join(base_dir, "fake_news_model.pkl")
)

vectorizer = joblib.load(
    os.path.join(base_dir, "tfidf_vectorizer.pkl")
)

# Test news
news = "The government announced a new education policy today."

# Clean text
def clean_text(text):
    text = text.lower()
    text = re.sub(r"http\S+|www\S+", "", text)
    text = re.sub(r"[^a-z\s]", "", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text

cleaned_news = clean_text(news)

# Convert text into TF-IDF
news_vector = vectorizer.transform([cleaned_news])

# Create SHAP explainer
explainer = shap.LinearExplainer(
    model,
    vectorizer.transform([
        "government announced education policy",
        "scientists discovered new technology",
        "official department released information"
    ])
)

# Calculate SHAP values
shap_values = explainer(news_vector)

# Display results
print("\nPrediction:", model.predict(news_vector)[0])


print("\nModel Classes:", model.classes_)
print("SHAP Base Values:", shap_values.base_values)
print("SHAP Output Values:", shap_values.values.shape)
print("\nSHAP Explanation:")

feature_names = vectorizer.get_feature_names_out()

values = shap_values.values[0]

top_indices = values.argsort()[::-1][:10]

for index in top_indices:
    if values[index] != 0:
        print(feature_names[index], ":", round(float(values[index]), 5))

