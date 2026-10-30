import sys
import json
import os
import joblib
import numpy as np

base_dir = os.path.dirname(os.path.abspath(__file__))

model = joblib.load(os.path.join(base_dir, 'fake_news_model.pkl'))
vectorizer = joblib.load(os.path.join(base_dir, 'tfidf_vectorizer.pkl'))

news_text = sys.argv[1]

transformed = vectorizer.transform([news_text])

proba = model.predict_proba(transformed)[0]
predicted_class = model.classes_[np.argmax(proba)]
confidence_score = round(float(np.max(proba)) * 100, 2)

feature_names = vectorizer.get_feature_names_out()
feature_array = transformed.toarray()[0]
top_indices = np.argsort(feature_array)[::-1][:10]
explanation = [feature_names[i] for i in top_indices if feature_array[i] > 0]

output = {
    "prediction": str(predicted_class),
    "confidenceScore": confidence_score,
    "explanation": explanation
}

print(json.dumps(output))
