# Build frontend
FROM node:20-alpine AS ui
WORKDIR /ui
COPY ui/package.json /ui/package.json
RUN npm install --no-audit --no-fund
COPY ui/ /ui/
RUN npm run build

# Build backend
FROM python:3.11-slim
ENV PYTHONUNBUFFERED=1 PORT=8000
WORKDIR /app
COPY app/ /app/
COPY --from=ui /ui/dist /app/static
RUN pip install --no-cache-dir -r /app/requirements.txt
EXPOSE 8000
# Use $PORT if provided (Railway), else 8000
CMD ["sh","-c","uvicorn app:app --host 0.0.0.0 --port ${PORT:-8000}"]
