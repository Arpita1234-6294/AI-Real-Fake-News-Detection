import pandas as pd

# Load datasets
fake_data = pd.read_csv("dataset/Fake.csv", encoding="latin1")
real_data = pd.read_csv("dataset/True.csv", encoding="latin1")

# Display dataset information
print("FAKE NEWS DATASET")
print("Shape:", fake_data.shape)
print("Columns:", fake_data.columns.tolist())

print("\nREAL NEWS DATASET")
print("Shape:", real_data.shape)
print("Columns:", real_data.columns.tolist())

# Display first 5 rows
print("\nFake News Samples:")
print(fake_data.head())

print("\nReal News Samples:")
print(real_data.head())