import sys
import os
import json
import cv2

# Usage: python enhance.py <image_path> <optional_out_path>
if __name__ == '__main__':
    if len(sys.argv) < 2:
        print(json.dumps({'error': 'missing image path argument'}))
        sys.exit(1)
        
    img_path = sys.argv[1]
    out_path = None
    if len(sys.argv) > 2 and sys.argv[2]:
        out_path = sys.argv[2]
        
    try:
        img = cv2.imread(img_path)
        if img is None:
            print(json.dumps({'error': f'could not load image: {img_path}'}))
            sys.exit(1)
            
        # Convert image to grayscale for CLAHE contrast enhancement
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        
        # Apply CLAHE (Contrast Limited Adaptive Histogram Equalization)
        # clipLimit=3.0 and tileGridSize=(8, 8) provide professional radiographic enhancement
        clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
        enhanced_gray = clahe.apply(gray)
        
        # Convert back to BGR color space to behave like standard X-ray color space downstream
        enhanced_color = cv2.cvtColor(enhanced_gray, cv2.COLOR_GRAY2BGR)
        
        # Determine output file path
        if out_path:
            out_file = out_path
        else:
            base_name = os.path.basename(img_path)
            out_file = os.path.join(os.path.dirname(__file__), '..', 'reports', f'enhanced_{base_name}')
            
        os.makedirs(os.path.dirname(out_file), exist_ok=True)
        cv2.imwrite(out_file, enhanced_color)
        
        # Return path relative to the root project directory for backend static serving
        rel_path = os.path.relpath(out_file, os.path.join(os.path.dirname(__file__), '..')).replace('\\', '/')
        print(json.dumps({'enhanced': rel_path}))
        
    except Exception as e:
        print(json.dumps({'error': str(e)}))
