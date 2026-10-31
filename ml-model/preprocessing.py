import pandas as pd
import re

# Step 1: Load datasets

fake_data = pd.read_csv("dataset/Fake.csv", encoding="latin1")
real_data = pd.read_csv("dataset/True.csv", encoding="latin1")

# Step 2: Add labels

fake_data["label"] = "FAKE"
real_data["label"] = "REAL"

# Step 3: Combine datasets

data = pd.concat([fake_data, real_data], ignore_index=True)

print("Original Dataset Shape:", data.shape)

# Step 4: Check missing values

print("\nMissing Values:")
print(data.isnull().sum())

# Step 5: Remove rows with missing news text or title

data.dropna(subset=["title", "text"], inplace=True)

# Step 6: Remove duplicate news articles

data.drop_duplicates(subset=["title", "text"], inplace=True)

# Step 7: Reset index

data.reset_index(drop=True, inplace=True)

def clean_text(text):

    # Convert text into lowercase
    text = text.lower()

    # Remove URLs
    text = re.sub(r"http\S+|www\S+", "", text)

    # Remove special characters and numbers
    text = re.sub(r"[^a-z\s]", "", text)

    # Remove extra spaces
    text = re.sub(r"\s+", " ", text).strip()

    return text

# Clean title and news text
data["title"] = data["title"].apply(clean_text)
data["text"] = data["text"].apply(clean_text)

# Combine title and news text

data["content"] = data["title"] + " " + data["text"]

# Display combined news
print("\nCombined News Sample:")
print(data["content"].iloc[0])

print("\nTotal Records:", len(data))
# Step 8: Display cleaned dataset

print("\nCleaned Dataset Shape:", data.shape)

print("\nLabel Distribution:")
print(data["label"].value_counts())

print("\nMissing Values After Cleaning:")
print(data.isnull().sum())
# Display cleaned samples
print("\nCleaned News Samples:")
print(data[["title", "label"]].head(10))