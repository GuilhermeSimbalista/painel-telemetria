# Build a partir da raiz do repositório para copiar o core/
FROM python:3.12-slim

WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1

COPY core /core
RUN pip install --no-cache-dir /core

COPY simulator/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY simulator/simulator ./simulator

ENTRYPOINT ["python", "-m", "simulator"]
