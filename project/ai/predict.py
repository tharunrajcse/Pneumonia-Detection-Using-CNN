import sys
import json
import os
from tensorflow.keras.models import load_model
from tensorflow.keras.preprocessing import image
import numpy as np

MODEL_PATH = os.path.join(os.path.dirname(__file__), 'pneumonia_model.h5')

# Usage: python predict.py <image_path>
if __name__ == '__main__':
    img_path = sys.argv[1]
    # load model
    model = load_model(MODEL_PATH)
    img = image.load_img(img_path, target_size=(128,128), color_mode='rgb')
    x = image.img_to_array(img)
    x = x/255.0
    x = np.expand_dims(x, axis=0)
    preds = model.predict(x, verbose=0)[0]
    # assume binary: [normal_prob, pneumonia_prob] or single sigmoid
    if preds.shape[0]==2:
        normal = float(preds[0])
        pneu = float(preds[1])
    else:
        pneu = float(preds[0])
        normal = 1.0 - pneu
    prediction = 'PNEUMONIA' if pneu>normal else 'NORMAL'
    confidence = max(pneu, normal)*100
    out = { 'prediction': prediction, 'confidence': round(confidence,2) }
    print(json.dumps(out))
