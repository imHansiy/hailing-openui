"""Only the versioned compressed OpenUI runtime, no messages or session data."""
from base64 import b64encode
from pathlib import Path
from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse

router = APIRouter()
SIZE = 256 * 1024
ASSET = Path(__file__).with_name('renderer.gz')

@router.get('/engine/{part}')
def engine(part: int):
    if part < 0 or part * SIZE >= ASSET.stat().st_size:
        raise HTTPException(status_code=404)
    with ASSET.open('rb') as f:
        f.seek(part * SIZE)
        chunk = f.read(SIZE)
    return JSONResponse({'payload': b64encode(chunk).decode('ascii')},
                        headers={'Cache-Control': 'private, no-cache', 'X-Content-Type-Options': 'nosniff'})
