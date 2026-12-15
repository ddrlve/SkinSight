# SkinSight: Notebooks

COMP6826001 Deep Learning, Final Project.

## Source notebooks (without output)

The pipeline runs on Kaggle, top to bottom, in this order.

| Notebook | Purpose |
| -------- | ------- |
| `01_eda.ipynb` | First look at the candidate datasets |
| `02_data.ipynb` | Data audit, duplicate grouping, face crop, train/validation/test split |
| `03_train.ipynb` | Training for every experiment, selected with the `EXPERIMENT` variable |
| `04_evaluate.ipynb` | Run comparison, test set, full-face check, error analysis, Grad-CAM |
| `05_seed_runs.ipynb` | E1 retrained with extra seeds (1, 2, 3, 4): mean ± std macro-F1 on validation and test |

`references_notebook/` holds the course lab notebooks, used only as a style reference.

## Executed notebooks (`runs/`, with saved output)

| Order | Notebook | Content |
| ----- | -------- | ------- |
| 1 | `runs/02_data.ipynb` | Data audit, duplicates, face crop, split |
| 2 | `runs/03_train_B0.ipynb` | Baseline: CNN trained from scratch |
| 3 | `runs/03_train_E1.ipynb` | Transfer learning with EfficientNetV2B0 (the model used by the app) |
| 4 | `runs/03_train_E2.ipynb` | Multi-task (skin problem and skin type), negative result |
| 5 | `runs/03_train_E3.ipynb` | Augmentation experiment |
| 6 | `runs/03_train_E5.ipynb` | Lightweight backbone, MobileNetV3 |
| 7 | `runs/04_evaluate.ipynb` | Comparison, test set, full face, error analysis, Grad-CAM, shortcut check |

## Code version notes

One training notebook serves every experiment, and its code changed between runs:

- **B0** used the earliest version: the curve plots and learning rate log differ, and it has no diagnosis table.
- **E1 and E2** ran before E3 and E5 were redefined as single-head models, and before a small cleanup of the training log.
- **E3 and E5** use the same logic as the final `03_train.ipynb`.
- **The diagnosis table in `runs/03_train_E2.ipynb`** reads "14 of 22". The history file of that run has one duplicated epoch row. The correct value is best epoch 13 of 21, as in `runs/04_evaluate.ipynb` (Table 2), which drops the duplicate before plotting.

A code comparison shows that these differences are in logging, display, and the definitions of other experiments, not in the data pipeline, model, or loss of the experiments that ran.

## Note on images

The executed notebooks contain sample face images from public Kaggle datasets, shown for academic assessment. The images belong to their original sources and are not licensed for reuse from this repository. The license of the main problem dataset is not stated by its publisher.
