<h1 align="center"><img src="assets/banner.svg" alt="SkinSight" width="100%"></h1>

**SkinSight**: one face photo in; the dominant visible skin problem (acne, blackheads and pores, dark spots, wrinkles), a Grad-CAM heatmap of where the model looked, and general care tips matched to your skin type out. Skin type comes from a short questionnaire.

**Live:** [Website (Vercel)](https://skin-sight-analyzer.vercel.app) | [Streamlit app](https://skinsight-analyzer.streamlit.app) | [Slides](docs/laporan/SkinSight_Final_Presentation.pptx) | [User testing form](https://docs.google.com/forms/d/e/1FAIpQLSepd5kkPwKwxEL3ehhak0nRiUw7Qdaws4TrlYTG1NNvd7tXJA/viewform)

[Why](#why) | [Pipeline](#pipeline) | [Model](#model) | [Experiments](#experiments) | [Data](#data-used) | [Results](#results) | [Run on Kaggle](#running-on-kaggle) | [Run the app](#running-the-app) | [Limitations](#limitations)

> **Disclaimer.** SkinSight is a screening aid built for academic research. It is **not** a medical device, does not diagnose disease, and does not replace a dermatologist.

---

## Why

People pick skincare by trial and error because a dermatologist visit is expensive and hard to reach. SkinSight gives a quick first look: which problem is most visible, where on the face the model sees it, and which general care fits your skin type.

## Pipeline

Built with **TensorFlow / Keras**. Four self-contained Kaggle notebooks, then a local app. Notebooks hand files to each other through Kaggle **Add Input → Notebook Output**. The test split stays locked until the end of `04_evaluate`, and model selection uses validation only.

```mermaid
flowchart TD
    D1["killa92<br/>skin type + 200 labeled faces"] --> N2
    D2["ahmedismaiil<br/>skin problems, 9,770 images"] --> N2
    N1["01_eda (CPU, done)<br/>killa92 audit"] -.-> N2
    N2["02_data (CPU)<br/>audit, de-duplicate, face crop,<br/>leak-safe splits, full-face eval set"] --> N3
    N3["03_train (GPU)<br/>one notebook, EXPERIMENT = B0 / E1 / E2 / E3 / E5<br/>one Kaggle version per run"] --> N4
    N4["04_evaluate<br/>comparison, full-face test, shortcut check,<br/>skin tone, errors, Grad-CAM, locked test"] --> APP
    KB["knowledge_base.json<br/>causes + care tips, sourced"] --> APP
    APP["Deployment<br/>Streamlit Community Cloud (app/)<br/>Vercel, model in the browser (website/)"]
```

## Model

```mermaid
flowchart LR
    I["Face photo"] --> C["Face crop, resize,<br/>preprocess_input"]
    C --> B["EfficientNetV2B0<br/>(ImageNet, fine-tuned)"]
    B --> P["problem head<br/>softmax, 4 classes"]
    B -.-> G["Grad-CAM"]
    P --> K["knowledge_base.json"]
    Q["Skin type<br/>questionnaire"] --> K
    K --> O["Problem, heatmap,<br/>care tips"]
    G --> O
```

- **Backbone:** `keras.applications` EfficientNetV2B0 (MobileNetV3 for the light version), fine-tuned in two stages: frozen first, then the top layers with a lower learning rate.
- **Skin type is not predicted by the app model.** Experiment E2 added a skin-type head: val macro-F1 0.37 (random guess 0.26), and problem macro-F1 fell from 0.93 to 0.89. The app asks the user instead.
- **Augmentation:** flip, small rotation, zoom, brightness and contrast only. Hue and saturation stay unchanged because dark spots are a color signal.
- **Source-balanced training:** the problem dataset holds uneven numbers of augmented copies, so each source photo counts once.
- **Explanation:** Grad-CAM highlights the image regions that raised the score of the predicted class.
- **Dominant problem:** each training image has one label, so the problem head names the most visible problem. Several problems per face come only from region crops (forehead, cheeks, nose, chin), tested as experiment E4.
- **Care tips** come from a hand-written, sourced table, not from the model.

## Experiments

| ID | Change | Hypothesis |
| -- | ------ | ---------- |
| B0 | Small CNN from scratch, problem head only | Minimum bar |
| E1 | EfficientNetV2B0, transfer learning | Pretrained features beat B0 |
| E2 | E1 + skin-type head (multi-task) | Problem macro-F1 does not drop; skin type for free (not supported) |
| E3 | E1 without augmentation | Augmentation raises val macro-F1 and shrinks the train/val gap |
| E4 | Region crops vs. whole face (inference only) | Region crops work better on full-face photos |
| E5 | E1 with MobileNetV3 | Close to EfficientNetV2B0 at much lower CPU latency |

Primary metric: macro-F1 (the unweighted mean of per-class F1). Full-face check: AUROC per problem on 200 real face photos.

## Data Used

| Dataset | Role | Source |
| ------- | ---- | ------ |
| Skin Issues v2 (acne, blackheads and pores merged, dark spots, wrinkles) | Problem head: train / val / test | https://www.kaggle.com/datasets/ahmedismaiil/skin-issues-version-2-dataset-balanced |
| Facial Skin Analysis and Type Classification | Skin-type experiment E2 only; 200 labeled faces as full-face evaluation only | https://www.kaggle.com/datasets/killa92/facial-skin-analysis-and-type-classification |

Splits are grouped by duplicate images, and later notebooks check their SHA-256 hashes before use.

Datasets are **not** redistributed in this repo. Limits of each dataset, and the datasets considered and rejected, are in [data/README.md](data/README.md).

## Repository Layout

```
skinsight/
├── README.md
├── LICENSE                   # MIT, code only; datasets keep their own licenses
├── requirements.txt          # every package used across notebooks and the app
├── assets/banner.svg
├── data/
│   └── README.md             # sources, download, audit, split hashes (no images in git)
├── notebooks/                # each notebook is self-contained and runs top to bottom on Kaggle
│   ├── 01_eda.ipynb          # killa92 audit
│   ├── 02_data.ipynb         # audit, clean, face crop, splits, full-face eval set
│   ├── 03_train.ipynb        # one training notebook, EXPERIMENT selects the run
│   ├── 04_evaluate.ipynb     # comparison, full-face, shortcut check, errors, Grad-CAM, test
│   ├── runs/                 # executed notebooks with output (see [notebooks](notebooks/README.md))
│   └── references_notebook/  # course lab notebooks, style reference only
├── app/                      # Streamlit app (Streamlit Community Cloud)
│   ├── streamlit_app.py      # demo app, runs on CPU with the E1 .keras model
│   ├── models/               # E1_float32.keras
│   ├── knowledge_base.json   # causes and care tips per problem and skin type, with sources
│   ├── inci.json             # ingredient functions for the ingredient checker
│   └── requirements.txt      # packages for the app only
├── website/                  # Next.js website on Vercel, the E1 model runs in the browser (see [website](website/README.md))
├── fullface/                 # version B: full-face multi-problem detector, experimental
├── docs/
│   ├── laporan/              # final presentation (.pptx)
│   ├── demo-video/           # storyboard of the demo video
│   └── user-testing/         # Google Form script, scoring tests, research plan
└── documents/                # course brief
```

There is no `src/` or `config/` package: Kaggle is the experiment environment and this repo is the submission archive, so every notebook installs and defines what it needs, and keeps its hyperparameters in one config cell at the top. The app is the only real `.py` file. Mapping to the suggested layout in the brief:

| Suggested folder | Here |
| ---------------- | ---- |
| `data/` | [data/README.md](data/README.md); images are downloaded from Kaggle, not committed |
| `notebooks/` | `notebooks/` (code) and `notebooks/runs/` (executed, with outputs) |
| `src/`, `config/` | inside each notebook: config cell, pipeline, model, loss, metrics |
| `outputs/` | figures and tables in the executed notebooks; models in `app/models/` and `website/public/model/` |
| `app/` | `app/` (Streamlit) and `website/` (Vercel) |
| `report/` | `docs/laporan/` (slides), `docs/demo-video/`, `docs/user-testing/` |

## Running on Kaggle

1. Create a notebook. Accelerator: **None (CPU)** for `02_data`, **GPU T4** for `03_train`. Turn internet on (pip install, ImageNet weights).
2. **Add Input** the datasets the notebook needs (both datasets for `02_data`), and the output of the previous notebook for `03_train` and `04_evaluate`.
3. Run all. In `02_data`, read the Gate summary, fill in `DECISIONS`, run all again.
4. In `03_train`, set `EXPERIMENT`, run the dry-run cell, review it, then set `RUN_FULL_TRAINING = True`. **Save Version** after each run; that version is the record of the experiment.
5. Download what belongs in git (`data/splits/`, small figures and tables) into this repo.

No local GPU is needed: all training runs on the free Kaggle GPUs.

## Running the App

1. The model is already in `app/models/E1_float32.keras` (exported by `04_evaluate` on Kaggle).
2. Install and run (Python 3.11 or 3.12):

```bash
python -m venv .venv && source .venv/bin/activate    # Windows: .venv\Scripts\activate
pip install -r app/requirements.txt
streamlit run app/streamlit_app.py
```

The app (Indonesian and English): upload or take a photo, select one skin area, answer two skin-type questions, then read the dominant visible problem, a Grad-CAM heatmap, and care tips based on American Academy of Dermatology pages (`app/knowledge_base.json`). A second tab checks the ingredient lists of up to 5 products at once (name matching, not a model): cautions and drying overlaps come from a small sourced table, and ingredient functions come from `app/inci.json`, built on 2026-11-29 from the [Open Beauty Facts ingredient taxonomy](https://github.com/openfoodfacts/openfoodfacts-server/blob/main/taxonomies/beauty/ingredients-cosing-obf.txt) (European Commission CosIng inventory, ODbL 1.0).

Uploaded photos are processed in memory and are not saved.

**Deploy (Streamlit Community Cloud):** push the repo to GitHub including the model (`git add -f app/models/E1_float32.keras`), create an app on share.streamlit.io with main file `app/streamlit_app.py`.

## Results

Test set: 557 images, one per source photo, used once. Model chosen on validation (E1). One seed per run, 95% bootstrap CI. Overlapping intervals mean the ranking between models is uncertain.

| Model | Change | Val macro-F1 | Test macro-F1 [95% CI] | Test accuracy | Full-face acne AUROC | CPU latency (Kaggle) |
| ----- | ------ | ------------ | ---------------------- | ------------- | -------------------- | -------------------- |
| B0 | CNN from scratch | 0.751 | 0.683 [0.634, 0.729] | 0.799 | 0.661 | 33 ms |
| **E1** | EfficientNetV2B0 | **0.929** | **0.874** [0.838, 0.908] | 0.907 | 0.690 | 341 ms |
| E2 | E1 + skin-type head | 0.893 | 0.848 [0.809, 0.886] | 0.882 | 0.620 | 348 ms |
| E3 | E1 without augmentation | 0.913 | 0.890 [0.854, 0.921] | 0.914 | 0.656 | 341 ms |
| E5 | MobileNetV3Large | 0.917 | 0.868 [0.832, 0.901] | 0.905 | 0.704 | 204 ms |

- Transfer learning is the clear gain: E1 beats B0 by 0.190 [0.140, 0.246] on test.
- E1, E3 and E5 are close; augmentation helped on validation but not on test, so its effect is inconclusive.
- On full-face photos only acne is clearly above chance (E1 AUROC 0.69; the other problems 0.46 to 0.54).
- Skin type (E2) was not learnable: val macro-F1 0.37. The app uses a questionnaire.

## Limitations

- The 9,770 problem images come from about 4,000 unique source photos; the rest are augmented copies.
- One label per training image: the app names the dominant problem, not every problem on the face.
- Problem images are partly close-ups while users upload full faces; measured on the full-face set and stated in the report.
- Image sources, labelers, and licenses of the datasets are partly unknown ([data/README.md](data/README.md)).
- No skin-tone labels in either dataset; a skin-tone audit has not been done.
- Not a diagnosis tool; no disease classes. See a dermatologist for painful, spreading or persistent skin problems.

## Course

Final project for COMP6826001 Deep Learning.

## Team

Dian Rakhmawati Lestari
