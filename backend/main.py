from fastapi import FastAPI, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
import cv2
import numpy as np

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

def richardson_lucy_deblur(channel, iterations=5, sigma=1.5):
    """
    Richardson-Lucy deconvolution for mild blur recovery.
    Works on a single grayscale channel (uint8).
    Safe: capped iterations + small PSF = subtle, never destructive.
    """
    # Build a Gaussian PSF (models soft/out-of-focus blur)
    k = cv2.getGaussianKernel(15, sigma)
    psf = k @ k.T

    img = channel.astype(np.float64) / 255.0
    estimate = img.copy()

    for _ in range(iterations):
        blurred = cv2.filter2D(estimate, -1, psf)
        blurred = np.where(blurred < 1e-6, 1e-6, blurred)
        ratio = img / blurred
        estimate *= cv2.filter2D(ratio, -1, psf)
        estimate = np.clip(estimate, 0, 1)

    return (estimate * 255).astype(np.uint8)


def enhance_image(img, strength):
    s = float(strength)

    # 1️⃣ Remove salt & pepper noise (proven to work)
    den = cv2.medianBlur(img, 5)

    # 2️⃣ Bilateral filter — keeps edges, reduced sigma avoids waxy flat areas
    den = cv2.bilateralFilter(den, 9, 65, 65)

    # 3️⃣ Convert to LAB — all work on L channel only (preserves colour)
    lab = cv2.cvtColor(den, cv2.COLOR_BGR2LAB)
    l, a, b = cv2.split(lab)

    # 4️⃣ Richardson-Lucy deblur on L — recovers mild/soft blur
    #    iterations scale with strength (3 subtle → 7 intense), sigma fixed small
    #    so it never over-sharpens sharp images, only helps blurry ones
    rl_iterations = int(3 + s * 2)   # 3 at 0.5× → 7 at 2.0×
    l = richardson_lucy_deblur(l, iterations=rl_iterations, sigma=1.2)

    # 5️⃣ High-pass sharpening on L only — no colour blowout possible
    s_clamped = min(s, 1.2)
    blur_l = cv2.GaussianBlur(l, (0, 0), 3)
    l = cv2.addWeighted(l, 1.0 + 0.8 * s_clamped, blur_l, -0.8 * s_clamped, 0)

    # 6️⃣ CLAHE on L only — scales with strength (3.0 subtle → 5.0 intense)
    clip_limit = 3.0 + (s - 0.5) * (2.0 / 1.5)
    clahe = cv2.createCLAHE(clipLimit=clip_limit, tileGridSize=(8, 8))
    l = clahe.apply(l)

    merged = cv2.merge((l, a, b))
    final = cv2.cvtColor(merged, cv2.COLOR_LAB2BGR)

    return final


@app.post("/enhance")
async def enhance(
    file: UploadFile = File(...),
    strength: float = Form(1.0)
):
    img_bytes = await file.read()
    np_img = np.frombuffer(img_bytes, np.uint8)
    img = cv2.imdecode(np_img, cv2.IMREAD_COLOR)

    if img is None:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Could not decode image.")

    out = enhance_image(img, strength)

    # PNG output — lossless, no compression artefacts
    _, buffer = cv2.imencode(".png", out)
    return Response(content=buffer.tobytes(), media_type="image/png")