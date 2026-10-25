import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
import joblib
# Step 1: Create a practice dataset

data = {
"news": [
"The government announced a new education policy.",
"Scientists discovered that humans can survive without water forever.",
"The national team won the final match.",
"Eating one fruit guarantees that every disease will disappear.",
"The school announced its examination schedule.",
"Drinking magic water cures every illness instantly."
],
"label": [
"REAL",
"FAKE",
"REAL",
"FAKE",
"REAL",
"FAKE"
]
}

df = pd.DataFrame(data)

# Step 2: Separate news and labels

X = df["news"]
y = df["label"]

# Step 3: Convert text into numerical features

vectorizer = TfidfVectorizer()
X_numbers = vectorizer.fit_transform(X)

# Step 4: Create the machine learning model

model = LogisticRegression()

# Step 5: Train the model

model.fit(X_numbers, y)

# Step 6: Save the trained model and vectorizer
joblib.dump(model, "fake_news_model.pkl")
joblib.dump(vectorizer, "tfidf_vectorizer.pkl")

print("Model saved successfully!")

print("Model training completed!")

# Step 6: Test the model with new news

new_news = [
"The school announced a new education policy."
]

new_news_numbers = vectorizer.transform(new_news)

prediction = model.predict(new_news_numbers)

print("\nNews:", new_news[0])
print("Prediction:", prediction[0])
