import sys
import os
import json
import numpy as np
import cv2
import tensorflow as tf
from tensorflow.keras.models import load_model
from tensorflow.keras.preprocessing import image

MODEL_PATH = os.path.join(os.path.dirname(__file__), 'pneumonia_model.h5')

# Usage: python gradcam.py <image_path> <optional_out_path>
if __name__ == '__main__':
    img_path = sys.argv[1]
    out_path = None
    if len(sys.argv) > 2 and sys.argv[2]:
        out_path = sys.argv[2]

    try:
        model = load_model(MODEL_PATH)

        # Load and preprocess image at the model's expected input size (128x128)
        img = image.load_img(img_path, target_size=(128, 128), color_mode='rgb')
        x = image.img_to_array(img)
        x = np.expand_dims(x, axis=0).astype(np.float32) / 255.0

        # Automatically detect the last convolutional layer
        last_conv_layer = None
        last_conv_idx = None
        for idx, layer in enumerate(model.layers):
            if isinstance(layer, tf.keras.layers.Conv2D):
                last_conv_layer = layer
                last_conv_idx = idx

        if last_conv_layer is None:
            print(json.dumps({'error': 'no conv layer found in model'}))
            sys.exit(0)

        # Split model into two parts:
        # Part 1: input → last conv layer output
        # Part 2: last conv layer output → final prediction
        # This avoids the Keras 3 Sequential model GradientTape tracking issue.

        # Build the feature extractor (up to and including the last conv layer)
        feature_extractor = tf.keras.models.Sequential(model.layers[:last_conv_idx + 1])
        # Build the classifier (all layers after the last conv layer)
        classifier = tf.keras.models.Sequential(model.layers[last_conv_idx + 1:])

        # Use a tf.Variable so GradientTape can track it
        x_var = tf.Variable(x, trainable=False, dtype=tf.float32)

        with tf.GradientTape() as tape:
            # Extract conv features (watch the conv_outputs variable)
            conv_outputs = feature_extractor(x_var, training=False)
            tape.watch(conv_outputs)
            # Run classifier on conv features
            predictions = classifier(conv_outputs, training=False)

            # Binary sigmoid or softmax
            if predictions.shape[-1] == 1:
                loss = predictions[:, 0]
            else:
                pred_index = tf.argmax(predictions[0])
                loss = predictions[:, pred_index]

        # Gradients of loss w.r.t. conv feature map
        grads = tape.gradient(loss, conv_outputs)

        if grads is None:
            raise ValueError(
                "Gradient computation returned None. "
                "Possible Keras 3 model tracing issue."
            )

        # Global average pool gradients over spatial dims → importance weights
        pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))

        # Weight the conv feature maps and sum → heatmap
        conv_outputs_np = conv_outputs[0].numpy()    # (H, W, C)
        pooled_grads_np = pooled_grads.numpy()       # (C,)
        heatmap = np.dot(conv_outputs_np, pooled_grads_np)  # (H, W)

        # ReLU + normalize to [0, 1]
        heatmap = np.maximum(heatmap, 0)
        max_val = heatmap.max()
        if max_val > 0:
            heatmap = heatmap / max_val

        # Overlay heatmap on original X-ray image
        img_orig = cv2.imread(img_path)
        if img_orig is None:
            raise ValueError(f"Could not load original image: {img_path}")

        heatmap_resized = cv2.resize(heatmap, (img_orig.shape[1], img_orig.shape[0]))
        heatmap_colored = np.uint8(255 * heatmap_resized)
        heatmap_colored = cv2.applyColorMap(heatmap_colored, cv2.COLORMAP_JET)

        # Blend original image and heatmap (60% + 40%)
        superimposed = cv2.addWeighted(img_orig, 0.6, heatmap_colored, 0.4, 0)

        # Resolve output path
        if out_path:
            out_file = out_path
        else:
            base_name = os.path.basename(img_path)
            out_file = os.path.join(os.path.dirname(__file__), '..', 'reports', f'heatmap_{base_name}')

        os.makedirs(os.path.dirname(os.path.abspath(out_file)), exist_ok=True)
        cv2.imwrite(out_file, superimposed)

        # Return relative path from project root for backend static serving
        rel_path = os.path.relpath(
            out_file,
            os.path.join(os.path.dirname(__file__), '..')
        ).replace('\\', '/')
        print(json.dumps({'heatmap': rel_path}))

    except Exception as e:
        print(json.dumps({'error': str(e)}))
