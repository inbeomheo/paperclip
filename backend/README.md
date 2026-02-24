# ClaudeFlow Backend

Claude Code Sub-agent Workflow Designer API

## Setup

```bash
# Install dependencies
pip install -e ".[dev]"

# Copy environment variables
cp .env.example .env
# Edit .env with your Supabase credentials

# Run development server
uvicorn app.main:app --reload

# Run tests
pytest
```

## Tech Stack

- FastAPI
- Pydantic
- Supabase (PostgreSQL)
- pytest + pytest-asyncio
