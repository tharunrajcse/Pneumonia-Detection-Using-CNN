# AI-Based Pneumonia Detection and Medical Report Generation System

Project scaffold including frontend (React), backend (Node/Express), and AI (TensorFlow) scripts.

Structure:

project/
├── frontend/
├── backend/
├── ai/
├── uploads/
└── reports/

Setup (backend):
- cd project/backend
- copy .env.example to .env and edit
- npm install
- npm run dev

AI:
- Put `pneumonia_model.h5` into `project/ai/`
- Create a Python venv and install `project/ai/requirements.txt`
- Ensure `python` in PATH is the one with packages installed

PDF notes:
- `pdf2image` requires `poppler` to be installed on the system. On Windows, download Poppler and add its `bin` folder to `PATH`.
- The AI script `pdf_to_images.py` converts uploaded PDFs to JPEG pages for prediction.

Frontend:
- cd project/frontend
- npm install
- npm start

Notes:
- This scaffold provides endpoints and Python scripts called by Node.js. Adjust paths and environment variables as needed.
