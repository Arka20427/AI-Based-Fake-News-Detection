# AI-Based-Fake-News-Detection

A full-stack web application for detecting misinformation and analyzing news articles using Support Vector Machine (SVM) classifiers trained on the **IFND** (Indian Fake News Dataset) and **WELFake** datasets, paired with a **FastAPI** verifier that adds live Google News RSS source corroboration.

---
<img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/b2c02d0b-0949-4038-a957-e3d1244d343b" />


## Features

- **Article & Headline Analyzer (`AnalyzerWorkspace`)**: Paste news text or headlines to classify credibility via the FastAPI ML backend and view corroborating news matches.
- **Batch History (`BatchHistoryView`)**: Review previously analyzed items and results.
- **Indian News Feed (`IndianNewsFeedView`)**: Browse curated Indian newspaper sources and feeds.
- **Corpus & Models Overview (`CorpusModelsView`)**: Inspect dataset details and active model metadata.
- **Cyber Cell Report (`CyberCellReportView`)**: Generate structured reports for flagged misinformation.
- **API Configuration (`ApiConnectView`)**: Configure and test connectivity to the backend verification service.

---

## Live Source Corroboration

The FastAPI verifier supplements the WELFake and IFND SVM scores with Google News RSS searches. It performs general India/global searches and source-focused searches for **The Times of India**, **The Statesman**, **Bartaman Patrika**, and **Anandabazar Patrika**. The Bengali publisher searches use Bengali-language RSS results. Matching article links and publisher names are returned with the analysis.

---

## Tech Stack

- **Frontend**: React, TypeScript, Vite
- **Backend**: Python, FastAPI (`backend/main.py`), `requirements.txt`, Google News RSS source corroboration
- **Machine Learning**: Scikit-learn SVM models (`ifnd_svm_model.joblib`, `Welfake_svm_model.joblib`)
- **Data Collection**: Jupyter Notebook (`notebooks/01_dataset_collection.ipynb`)

---

## Project Structure

```text
fake news detector/
├── backend/
│   ├── .env.example
│   ├── main.py
│   └── requirements.txt
├── models/                   # Ignored in Git (download or train locally)
│   ├── ifnd_svm_model.joblib
│   └── Welfake_svm_model.joblib
├── notebooks/
│   └── 01_dataset_collection.ipynb
├── src/
│   ├── components/
│   │   ├── AnalyzerWorkspace.tsx
│   │   ├── ApiConnectView.tsx
│   │   ├── BatchHistoryView.tsx
│   │   ├── CorpusModelsView.tsx
│   │   ├── CyberCellReportView.tsx
│   │   ├── Header.tsx
│   │   └── IndianNewsFeedView.tsx
│   ├── data/
│   │   ├── corpusData.ts
│   │   └── indianNewspapers.ts
│   ├── services/
│   │   └── verifyApi.ts
│   ├── types/
│   │   └── detector.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .env.example
├── .gitignore
├── index.html
├── metadata.json
├── package.json
├── package-lock.json
├── tsconfig.json
└── vite.config.ts
```

---

## Getting Started

### 1. Clone the Repository

```bash
git clone [https://github.com/](https://github.com/)<Mainak-1808>/<AI-Based-Fake-News-Detection>.git
cd "<AI-Based-Fake-News-Detection>"
```

### 2. Model Files Setup

Trained `.joblib` model files are excluded from Git due to file size limits. To run predictions locally:

- Download `ifnd_svm_model.joblib` and `Welfake_svm_model.joblib` from `<add Google Drive / Hugging Face / GitHub Release link here>`, and place them inside the `models/` folder.
- *(Optional)* Reproduce or retrain the models using `notebooks/01_dataset_collection.ipynb` on a reviewed, representative, labeled dataset.

### 3. Backend Setup

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
```

Update `backend/.env` with your local configuration, then start the FastAPI server:

```bash
python main.py
```

*(You can also run `uvicorn main:app --reload` from `backend/`.)*

### 4. Frontend Setup

Open a new terminal in the project root:

```bash
npm install
cp .env.example .env
npm run dev
```

Update `.env` if your backend URL differs from the default.

---

## Environment Variables

Do **not** commit real `.env` files to version control. Use the provided templates instead:

- Root: `.env.example` → copy to `.env`
- Backend: `backend/.env.example` → copy to `backend/.env`

---
