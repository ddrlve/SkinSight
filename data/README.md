# Data

No image is stored in this repository. All datasets are public on Kaggle and Roboflow Universe, and every notebook reads them directly on Kaggle through **Add Input**. This folder documents where the data comes from, how it is cleaned and split, and how to check that a run used the same split.

## Sources

| Dataset                                                 | Used for                                                                                      | Size                        | License                        | Link                                                                                 |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------- | --------------------------- | ------------------------------ | ------------------------------------------------------------------------------------ |
| Skin Issues v2 (balanced), `ahmedismaiil`               | Problem classifier: train, val, test                                                          | 9,770 images, 5 folders     | Not stated on the dataset page | https://www.kaggle.com/datasets/ahmedismaiil/skin-issues-version-2-dataset-balanced  |
| Facial Skin Analysis and Type Classification, `killa92` | Skin-type experiment E2; 199 labeled faces as the full-face evaluation set (never trained on) | 4,093 images, 640 x 640     | Apache 2.0                     | https://www.kaggle.com/datasets/killa92/facial-skin-analysis-and-type-classification |
| Three Roboflow Universe COCO datasets                   | Version B, full-face detector (`fullface/`)                                                   | 4,673 images after cleaning | CC BY 4.0                      | listed in [fullface/README.md](../fullface/README.md#data)                           |

## How to get the data

On Kaggle (the way the notebooks were run): open the notebook, **Add Input**, search the dataset name, attach it. Paths in each notebook's config cell point to `/kaggle/input/...`.

Locally, with the Kaggle CLI and an API token in `~/.kaggle/kaggle.json` (never commit it):

```bash
kaggle datasets download -d ahmedismaiil/skin-issues-version-2-dataset-balanced -p data/raw --unzip
kaggle datasets download -d killa92/facial-skin-analysis-and-type-classification -p data/raw --unzip
```

`data/raw/` is gitignored.

## What the audit found (`notebooks/02_data.ipynb`)

- The 9,770 problem images come from about **4,032 unique source photos**. The rest are augmented copies, at very uneven rates: dark spots about 6 copies per photo, pores about 19, acne about 1.
- Blackheads (976 source photos) and pores (84 source photos) are **merged** into one class, `blackheads_pores`, so the model has 4 problem classes.
- Exact and near duplicates (perceptual hash) share a `group_id`. All copies of one photo go to the same split, so no photo leaks from train into val or test.
- Each training image gets sample weight `1 / copies of its group`, so every source photo counts once.
- `killa92` images are stretched to 640 x 640 by the provider, and its 0 to 5 condition scores have no stated labeler. They are used only as a rough full-face check.

## Splits

`02_data` writes the split CSVs and `split_manifest.json` once, with seed 42. Every later notebook re-hashes the CSVs it reads and stops if a hash differs. The files live in the Kaggle output of `02_data`; these are the values from the executed run in [notebooks/runs/02_data.ipynb](../notebooks/runs/02_data.ipynb):

| File                |  Rows | SHA-256                                                            |
| ------------------- | ----: | ------------------------------------------------------------------ |
| `problem_train.csv` | 6,568 | `df4349c3aa3956ac1bfe947c39e368286dcc1b60ca78e1061d7c77df2f2073c6` |
| `problem_val.csv`   |   570 | `c81a356996d67280ceddeda7dc1b0692ca365044940ef49650caea552fb8dd80` |
| `problem_test.csv`  |   557 | `bbef2cf07d4ce4f54f7f7a4dad0bc5fe69a50d5a34ac42493c349c3641d22981` |
| `skin_train.csv`    | 2,528 | `4b6bb4866706b97e303bc41099383d3b0bf9f99eff025f5fab3079b334a23c22` |
| `skin_val.csv`      |   213 | `018efaa03c37e9521261b22c3dc1ba0b2dbf4a6ffb670017f4108748ff434f36` |
| `skin_test.csv`     |   213 | `3aac2106e6826b633b1da1ee78367c23b4a8636d9839bccae336027d55af6bca` |
| `fullface_eval.csv` |   199 | `a173d2f9e31034b48c958ffb92576a35b33d9aa12345e138201af0634ce2763f` |

Val and test keep one image per source photo. The test split was opened once, at the end of `04_evaluate`, after the model was chosen on validation.

## Datasets considered and not used

| Dataset                                         | Reason                                                                                          |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `zyrexa303/skin-disease-classification-dataset` | 27 skin diseases (diagnosis is out of scope), mostly non-face images, color-jitter oversampling |
| `nayanchaure/acne-dataset`                      | Binary acne only, license unknown, covered by the main dataset                                  |
| ACNE04 / ACNE04-v2                              | Acne severity grades, severity grading was dropped from the scope                               |
| SCIN, Skin Defects                              | Not needed for the final scope                                                                  |

## Known limitations

- Image sources and labelers of the Kaggle datasets are partly unknown, Skin Issues v2 states no license.
- One label per image, so the classifier names the dominant visible problem only.
- Neither dataset has skin-tone labels, so no fairness claim is made.
- Datasets are not redistributed here. Cite and download them from their original pages.
