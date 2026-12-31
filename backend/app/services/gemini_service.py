
import os

from google import genai
from google.genai import types


GEMINI_MODEL = "gemini-3.8-flash"


def generate_gemini_response(prompt: str) -> str:
    """Generate a response using the Gemini API."""

    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise ValueError("GEMINI_API_KEY is missing.")

    if not prompt or not prompt.strip():
        raise ValueError("Prompt cannot be empty.")

    print("Connecting to Gemini API...")

    client = genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(
            timeout=120000,
            retry_options=types.HttpRetryOptions(
                initial_delay=1.0,
                attempts=3,
                http_status_codes=[
                    408, 429, 500, 502, 503, 504
                ],
            ),
        ),
    )

    print("Sending prompt to Gemini...")

    response = client.models.generate_content(
        model=GEMINI_MODEL,
        contents=prompt,
    )

    if not response.text:
        raise RuntimeError("Gemini returned an empty response.")

    print("Gemini response received.")

    return response.text.strip()
