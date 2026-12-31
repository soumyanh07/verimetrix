import math
import os

from google import genai
from google.genai import types


EMBEDDING_MODEL = os.getenv(
    "GEMINI_EMBEDDING_MODEL",
    "gemini-embedding-001",
)

EMBEDDING_DIMENSIONS = 768


def generate_embeddings(texts: list[str]) -> list[list[float]]:
    """Generate semantic embeddings for a list of text inputs."""

    if not texts:
        raise ValueError("At least one text is required.")

    if any(not isinstance(text, str) or not text.strip() for text in texts):
        raise ValueError("Every text must be a non-empty string.")

    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise ValueError("GEMINI_API_KEY is missing.")

    client = genai.Client(api_key=api_key)

    response = client.models.embed_content(
        model=EMBEDDING_MODEL,
        contents=texts,
        config=types.EmbedContentConfig(
            task_type="SEMANTIC_SIMILARITY",
            output_dimensionality=EMBEDDING_DIMENSIONS,
        ),
    )

    if not response.embeddings:
        raise RuntimeError("Gemini returned no embeddings.")

    if len(response.embeddings) != len(texts):
        raise RuntimeError("Unexpected number of embeddings returned.")

    embeddings = []

    for embedding in response.embeddings:
        if not embedding.values:
            raise RuntimeError("Gemini returned an empty embedding.")

        embeddings.append(list(embedding.values))

    return embeddings


def calculate_cosine_similarity(
    vector_a: list[float],
    vector_b: list[float],
) -> float:
    """Calculate cosine similarity between two embedding vectors."""

    if not vector_a or not vector_b:
        raise ValueError("Embedding vectors cannot be empty.")

    if len(vector_a) != len(vector_b):
        raise ValueError("Embedding dimensions must match.")

    dot_product = sum(a * b for a, b in zip(vector_a, vector_b))

    magnitude_a = math.sqrt(sum(a * a for a in vector_a))
    magnitude_b = math.sqrt(sum(b * b for b in vector_b))

    if magnitude_a == 0 or magnitude_b == 0:
        raise ValueError("Embedding vector magnitude cannot be zero.")

    similarity = dot_product / (magnitude_a * magnitude_b)

    return round(similarity, 4)


def calculate_semantic_similarity(
    reference: str,
    prediction: str,
) -> float:
    """Compare the semantic similarity of two text responses."""

    embeddings = generate_embeddings([reference, prediction])

    return calculate_cosine_similarity(
        embeddings[0],
        embeddings[1],
    )