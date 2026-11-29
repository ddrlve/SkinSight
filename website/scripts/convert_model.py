"""Konversi model Keras (E1) ke ONNX supaya bisa dijalankan di browser.

Jalankan dari root repo:  python website/scripts/convert_model.py
Butuh paket di luar app/requirements.txt: tf2onnx==1.17.0 onnx==1.23.2 (pasang di environment terpisah).
Sesudahnya buktikan kesetaraan: python website/scripts/make_fixtures.py, lalu npm test di folder website.
"""
import json
import sys
from pathlib import Path

import numpy as np
import onnx
import tensorflow as tf
import tf2onnx
from tensorflow.python.framework.convert_to_constants import convert_variables_to_constants_v2

sys.path.insert(0, "app")
import streamlit_app as ui  # noqa: E402

OUT = Path("website/public/model")
ONNX_PATH = OUT / "skinsight-e1.onnx"


def build_export(model):
    """Return (fungsi TensorFlow dengan output conv dan probs, bobot Dense head, nama layer conv)."""
    keras = ui.keras
    backbone = next(layer for layer in model.layers if isinstance(layer, keras.Model))
    conv_name = [layer.name for layer in backbone.layers if len(layer.output.shape) == 4][-1]
    features = keras.Model(backbone.inputs, [backbone.get_layer(conv_name).output, backbone.output])
    head = model.get_layer("problem")
    size = model.input_shape[1]

    @tf.function(input_signature=[tf.TensorSpec((1, size, size, 3), tf.float32, name="image")])
    def export(image: tf.Tensor) -> dict:
        """image: (1, H, W, 3). Return fitur terakhir (untuk Grad-CAM) dan probabilitas."""
        conv, pooled = features(image, training=False)
        return {"conv": conv, "probs": head(pooled)}

    return export, head.kernel.numpy(), conv_name


def to_onnx(export) -> list[int]:
    """Bekukan graf, konversi, lalu beri nama input dan output yang mudah dipakai. Return shape conv."""
    concrete = export.get_concrete_function()
    frozen = convert_variables_to_constants_v2(concrete, lower_control_flow=False)
    graph = frozen.graph.as_graph_def()
    # tensor konstan yang tertangkap sebagai placeholder dijadikan konstanta
    captured = {t.name.split(":")[0]: v for v, t in zip(frozen.graph.external_captures, frozen.graph.internal_captures)}
    for node in graph.node:
        if node.op == "Placeholder" and node.name in captured:
            value = captured[node.name].numpy()
            node.op = "Const"
            node.attr.clear()
            node.attr["dtype"].type = tf.as_dtype(value.dtype).as_datatype_enum
            node.attr["value"].tensor.CopyFrom(tf.make_tensor_proto(value))
    inputs = [node.name + ":0" for node in graph.node if node.op == "Placeholder"]
    outputs = [tensor.name for tensor in frozen.outputs]
    proto, _ = tf2onnx.convert.from_graph_def(graph, input_names=inputs, output_names=outputs, opset=17)
    names = sorted(concrete.structured_outputs)  # urutan output dict di TensorFlow = urutan nama
    renames = {proto.graph.input[0].name: "image", **{o.name: n for o, n in zip(proto.graph.output, names)}}
    for node in proto.graph.node:
        node.input[:] = [renames.get(x, x) for x in node.input]
        node.output[:] = [renames.get(x, x) for x in node.output]
    for value in [*proto.graph.input, *proto.graph.output]:
        value.name = renames.get(value.name, value.name)
    onnx.checker.check_model(proto)
    onnx.save(proto, str(ONNX_PATH))
    return [int(x) for x in concrete.structured_outputs["conv"].shape[1:]]


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    model = ui.load_model(str(ui.MODEL_PATH))
    export, weights, conv_name = build_export(model)
    conv_shape = to_onnx(export)
    meta = {"model": "E1-efficientnetv2b0-closeup", "classes": ui.CFG["classes"], "inputSize": model.input_shape[1],
            "cropSize": ui.CFG["crop_size"], "convName": conv_name, "convShape": conv_shape,
            "headWeights": np.round(weights, 8).tolist(), "unsureBelow": ui.CFG["unsure_below"]}
    (OUT / "skinsight-e1.json").write_text(json.dumps(meta, separators=(",", ":")))
    print(f"{ONNX_PATH}: {ONNX_PATH.stat().st_size / 1e6:.2f} MB, conv {conv_shape}, head {weights.shape}")


if __name__ == "__main__":
    main()
