# Televizor backend (FastAPI + Telethon).
# Build context is the repo root, see docker-compose.yml.
FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

COPY backend/requirements.txt .
RUN pip install -r requirements.txt

# Run as an unprivileged user. /app/sessions holds the Telethon bot session
# file and is mounted as a named volume (it inherits this ownership).
RUN useradd --create-home --uid 1000 app
# --chown so the app user can read sources even if the checkout is mode 0600.
COPY --chown=app:app backend/ .
RUN mkdir -p /app/sessions /app/data && chown app:app /app/sessions /app/data
USER app

EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
