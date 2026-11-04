from flask import Flask, request, jsonify
import joblib

app = Flask(__name__)

# Load the trained model and TF-IDF vectorizer

model = joblib.load("fake_news_model.pkl")
vectorizer = joblib.load("tfidf_vectorizer.pkl")

@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "Fake News Detection API is running!"
    })

@app.route("/predict", methods=["POST"])
def predict():
    data = request.get_json(silent=True)

    if not data or "news" not in data:
        return jsonify({
            "error": "Please provide news text."
        }), 400

    news = data["news"]

    if not isinstance(news, str) or not news.strip():
        return jsonify({
            "error": "News must be a non-empty string."
        }), 400

    # Convert news text into numerical features
    news_numbers = vectorizer.transform([news])

    # Predict the news label
    prediction = model.predict(news_numbers)[0]

    return jsonify({
        "news": news,
        "prediction": prediction,
        "notice": "Experimental prediction only; not verified fact."
    })


if __name__ == "__main__":
    app.run(debug=True, port=5000)
