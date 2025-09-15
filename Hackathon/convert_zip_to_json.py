import zipfile
import json
import os

def convert_zip_to_json(zip_path, output_json="dataset.json"):
    dataset = {}
    with zipfile.ZipFile(zip_path, "r") as zip_ref:
        zip_ref.extractall("dataset_temp")
        for file_name in zip_ref.namelist():
            if file_name.endswith(".txt"):
                with open(os.path.join("dataset_temp", file_name), "r", encoding="utf-8") as f:
                    dataset[file_name.replace(".txt", "")] = f.read().strip()
    with open(output_json, "w", encoding="utf-8") as f:
        json.dump(dataset, f, indent=4, ensure_ascii=False)
    print(f"Dataset saved to {output_json}")

if __name__ == "__main__":
    convert_zip_to_json("archive.zip")
