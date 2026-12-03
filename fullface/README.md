# SkinSight Full Face (version B, in progress)

A second model for the final project: object detection of several skin problems on one full-face photo. Version A (`notebooks/`, `app/`, `website/`) does not depend on this folder.

**Status (2026-12-03):** the data notebook has run on Kaggle. One detector experiment (F1) has finished, and its validation result is not good enough to show to users. The test set has not been opened. The website still runs version A only.

## Why a second model

Version A is trained on close-up photos with one label each. On full-face photos its AUROC ranges from 0.45 to 0.69. Finding several problems and their positions needs different labels: one bounding box per finding.

## Notebooks

Both run on Kaggle, top to bottom.

| Notebook | Purpose |
| -------- | ------- |
| `notebooks/01_data.ipynb` | Load the COCO datasets, remove duplicates, audit the classes, build the grouped split |
| `notebooks/02_train.ipynb` | One training notebook, `EXPERIMENT` selects the run, with a dry run before full training |

## Data

Three Roboflow Universe datasets in COCO format, licensed CC BY 4.0:

| Name used here | Dataset and author |
| -------------- | ------------------ |
| multiple_clean | [Skin Problem Detection Multiple Clean](https://universe.roboflow.com/parin-kittipongdaja-vwmn3/skin-problem-detection-multiple-clean), Parin Kittipongdaja |
| relabel_clean3 | [Skin Problem Detection Relabel Clean3](https://universe.roboflow.com/jerrover/skin-problem-detection-relabel-clean3-uenac), jerrover |
| akash | [Skin Problems Detection](https://universe.roboflow.com/akash-6ybc7/skin-problems-detection-jp4jv-8smaj), akash |

Cleaning goes from 9,223 files to 4,673 images: one image per duplicate group, enlarged skin crops removed, images without a box of a target class set aside. `relabel_clean3` is a relabel of `multiple_clean` photos, so its boxes are moved onto the larger versions of the same photos.

Boxes per class:

| Class | Train | Validation | Test | extra_train |
| ----- | ----- | ---------- | ---- | ----------- |
| acne | 10,584 | 1,923 | 1,890 | 9,467 |
| dark_spot | 2,422 | 482 | 431 | 17 |
| wrinkle | 1,310 | 306 | 307 | 0 |
| blackhead | 840 | 188 | 140 | 0 |
| pore | 650 | 140 | 96 | 3 |
| Images | 1,798 | 363 | 354 | 1,526 |

`wrinkle`, `blackhead` and `pore` are below the planned minimum (300 images and 1,000 train boxes per class). They are kept, and their results must be read with that in mind.

An annotation review of 50 images per source was done as an AI-assisted pre-check and has not yet been verified by the author. It indicates that many images have unlabeled findings.

## Model

RetinaNet from KerasHub with a ResNet50 and FPN backbone pretrained on COCO, input 640 px (letterbox), focal loss for classes and Huber loss for boxes, AdamW, staged fine-tuning. Anchors were adjusted after measuring how many train boxes they can match (acne rose from 71.3% to 91.1%, wrinkle from 63.8% to 90.8%).

## Experiments

| Run | Description | Status |
| --- | ----------- | ------ |
| M1 | Multi-label baseline without boxes, EfficientNetV2B0 | not run |
| F0 | Detector without pretrained weights | not run |
| F1 | Detector with COCO pretrained weights | done |
| F2 | F1 with augmentation | not run |
| F3 | Larger input (800 px) | not run |
| F4 | Adds the `extra_train` images | not run |
| F5 | ResNet18 backbone | not run |

## F1 result (validation, 363 images)

14 epochs, 121.5 minutes on a Kaggle T4, best epoch 6.

| Class | AP50 |
| ----- | ---- |
| acne | 0.154 |
| blackhead | 0.099 |
| dark_spot | 0.038 |
| pore | 0.027 |
| wrinkle | 0.005 |
| **mAP50** | **0.065** |

The target to show a class to users is AP50 of at least 0.30, and no class reaches it. The model overfits strongly: train loss falls to 0.16, while validation loss reaches 0.35 at epoch 5 and then rises to 0.46. Checks on decoding, non-max suppression, preprocessing and box positions found no bug. Possible causes, not yet proven: the stage 2 learning rate is too small, overfitting on 1,798 images without augmentation, and incomplete labels.

## Limitations

- Screening aid, not a diagnosis.
- No expert-labeled test set and no skin-tone labels.
- Class definitions have not been checked by a dermatologist.
