# FROM python:3.11-slim

# WORKDIR /app

# COPY requirements.txt .
# RUN pip install --no-cache-dir -r requirements.txt

# COPY app ./app

# # Install Helm
# RUN curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash

# # Copy Helm charts
# COPY ../helm-charts /app/helm-charts


# ENV PYTHONPATH=/app

# CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
# ---------- Base Image ----------
FROM python:3.11-slim

# ---------- System Dependencies ----------
RUN apt-get update && apt-get install -y \
    curl \
    bash \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# ---------- Install Helm ----------
RUN curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash

# ---------- Set Working Directory ----------
WORKDIR /app

# ---------- Copy Requirements ----------
COPY backend/requirements.txt .

# ---------- Install Python Dependencies ----------
RUN pip install --no-cache-dir -r requirements.txt

# ---------- Copy Backend Application ----------
COPY backend/app ./app

# ---------- Copy Helm Charts ----------
COPY helm-charts ./helm-charts

# ---------- Environment ----------
ENV PYTHONUNBUFFERED=1

# ---------- Expose Port ----------
EXPOSE 8000

# ---------- Start Server ----------
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

