FROM python:3.12-slim

WORKDIR /app

# Python output'u anında göster (buffering kapalı)
ENV PYTHONUNBUFFERED=1

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

CMD ["python", "sensor_simulator.py", "--register", "--simulate", "--interval", "15", "--api-url", "http://backend:8000/api"]
