import pandas as pd
import re
import joblib

from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix
)

# Step 1: Load datasets
print("Loading datasets...")

fake_data = pd.read_csv("dataset/Fake.csv", encoding="latin1")
real_data = pd.read_csv("dataset/True.csv", encoding="latin1")

# Step 2: Add labels
fake_data["label"] = "FAKE"
real_data["label"] = "REAL"

# Step 3: Combine datasets
data = pd.concat([fake_data, real_data], ignore_index=True)

# Step 4: Remove missing values and duplicates
data.dropna(subset=["title", "text"], inplace=True)
data.drop_duplicates(subset=["title", "text"], inplace=True)
data.reset_index(drop=True, inplace=True)

print("Dataset shape:", data.shape)

# Step 5: Clean text
def clean_text(text):
    text = str(text).lower()
    text = re.sub(r"http\S+|www\S+", "", text)
    text = re.sub(r"[^a-z\s]", "", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text

data["title"] = data["title"].apply(clean_text)
data["text"] = data["text"].apply(clean_text)

# Step 6: Combine title and news
data["content"] = data["title"] + " " + data["text"]

# Remove empty content
data = data[data["content"].str.strip() != ""]

X = data["content"]
y = data["label"]

# Step 7: Split training and testing data
X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42,
    stratify=y
)

print("Training records:", len(X_train))
print("Testing records:", len(X_test))

# Step 8: TF-IDF vectorization
vectorizer = TfidfVectorizer(
    stop_words="english",
    max_df=0.7,
    min_df=2
)

X_train_vectorized = vectorizer.fit_transform(X_train)
X_test_vectorized = vectorizer.transform(X_test)

# Step 9: Train Logistic Regression
print("\nTraining model...")

model = LogisticRegression(
    max_iter=1000,
    random_state=42
)

model.fit(X_train_vectorized, y_train)

# Step 10: Evaluate model
y_pred = model.predict(X_test_vectorized)

accuracy = accuracy_score(y_test, y_pred)

print("\nModel Evaluation Results")
print("-----------------------")
print("Accuracy:", round(accuracy * 100, 2), "%")

print("\nClassification Report:")
print(classification_report(y_test, y_pred))

print("\nConfusion Matrix:")
print(confusion_matrix(y_test, y_pred))

# Step 11: Save model and vectorizer
joblib.dump(model, "fake_news_model.pkl")
joblib.dump(vectorizer, "tfidf_vectorizer.pkl")

print("\nModel and vectorizer saved successfully!")

