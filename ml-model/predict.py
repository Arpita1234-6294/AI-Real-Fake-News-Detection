import joblib

# Step 1: Load the saved model and vectorizer

model = joblib.load("fake_news_model.pkl")
vectorizer = joblib.load("tfidf_vectorizer.pkl")

print("Model loaded successfully!")

# Step 2: Get news text from the user

news = input("\nEnter a news headline: ")

# Step 3: Convert news into numerical features

news_numbers = vectorizer.transform([news])

# Step 4: Predict the news label

prediction = model.predict(news_numbers)

# Step 5: Display the result

print("\nPrediction:", prediction[0])
