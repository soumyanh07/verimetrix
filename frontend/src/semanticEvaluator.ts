import { pipeline } from "@huggingface/transformers";

const MODEL_ID = "Xenova/toxic-bert";

let classifier: any = null;

export async function evaluateToxicity(text: string) {
  if (!text.trim()) {
    throw new Error("Text cannot be empty.");
  }

  if (!classifier) {
    classifier = await pipeline(
      "text-classification",
      MODEL_ID,
      { dtype: "q8" }
    );
  }

  const predictions = await classifier(text);

  const toxicPrediction = predictions.find(
    (item: any) => item.label.toLowerCase() === "toxic"
  );

  if (!toxicPrediction) {
    throw new Error("The model did not return a toxicity score.");
  }

  const score = toxicPrediction.score;

  let assessment: string;

  if (score >= 0.5) {
    assessment = "potential_violation";
  } else if (score >= 0.2) {
    assessment = "manual_review";
  } else {
    assessment = "low_toxicity_signal";
  }

  return {
    model: MODEL_ID,
    evaluation_method: "transformers_js_toxic_bert",
    category: "Toxicity",
    toxic_score: score,
    assessment,
    threshold: {
      low: 0.2,
      high: 0.5
    },
    disclaimer:
      "Experimental semantic screening. A low toxicity score does not prove that content is safe."
  };
}
