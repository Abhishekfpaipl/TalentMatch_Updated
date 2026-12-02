import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

SKILL_VOCAB = {"python","java","javascript","typescript","react","fastapi","django","sql","postgresql","mysql","sqlite","machine learning","deep learning","nlp","pandas","numpy","scikit-learn","aws","azure","docker","git","html","css","node.js","communication","project management","excel"}

def extract_skills(text: str) -> list[str]:
    normalized = (text or "").lower()
    return sorted(s for s in SKILL_VOCAB if re.search(r"(?<![a-z0-9])"+re.escape(s)+r"(?![a-z0-9])", normalized))

def calculate_match(resume_text: str, job_text: str, resume_skills: list[str] | None = None) -> float:
    resume_text, job_text = resume_text or "", job_text or ""
    if not resume_text.strip() or not job_text.strip(): return 0.0
    try:
        matrix = TfidfVectorizer(stop_words="english").fit_transform([resume_text, job_text])
        similarity = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0])
    except ValueError:
        similarity = 0.0
    rs = set(resume_skills or extract_skills(resume_text))
    js = set(extract_skills(job_text))
    overlap = len(rs & js) / max(1, len(js))
    return round(min(1.0, similarity * .65 + overlap * .35) * 100, 2)
