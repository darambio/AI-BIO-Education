-- ============================================================
-- AI-BIO LMS Seed Data
-- ============================================================

-- 기본 관리자 / 샘플 사용자
-- 비밀번호: 모두 "password123" (SHA-256 해시)
-- SHA-256("password123") = ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f
INSERT OR IGNORE INTO users (email, password_hash, name, role, affiliation, major, user_type) VALUES
  ('admin@aibio.edu', 'ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f', '시스템 관리자', 'admin', 'AI-BIO 교육센터', '플랫폼 운영', 'professional'),
  ('instructor@aibio.edu', 'ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f', '김바이오 교수', 'instructor', '서울대학교', '생명공학', 'professional'),
  ('student@aibio.edu', 'ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f', '이수강', 'student', '연세대학교', '생명과학', 'student'),
  ('demo@aibio.edu', 'ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f', '박데모', 'student', '셀트리온', '바이오의약', 'professional');

-- 모듈 (3개)
INSERT OR IGNORE INTO modules (id, order_num, title, subtitle, description, level, duration_weeks, duration_hours, icon, color) VALUES
  (1, 1, '모듈 1: AI 기초', 'AI Fundamentals', 'AI/ML/DL의 개념과 원리, 주요 알고리즘, 딥러닝 입문까지 AI의 기초를 체계적으로 학습합니다.', 'beginner', 4, 16, 'fa-brain', '#27AE60'),
  (2, 2, '모듈 2: 바이오데이터', 'Biological Data', '바이오 데이터의 특성과 전처리, 주요 바이오데이터베이스 활용법을 Python 실습과 함께 학습합니다.', 'intermediate', 4, 16, 'fa-dna', '#2E6B9E'),
  (3, 3, '모듈 3: 실전 응용', 'Real-world Applications', 'AlphaFold를 이용한 단백질 구조 예측, CRISPR 유전자 치료제 파이프라인 구축을 실습합니다.', 'advanced', 6, 24, 'fa-flask', '#E67E22');

-- 챕터 (8개 장)
INSERT OR IGNORE INTO chapters (id, module_id, order_num, chapter_num, title, subtitle, description, learning_objectives, duration_minutes, level, colab_url, video_url) VALUES
  (1, 1, 1, 1, 'AI란 무엇인가?', 'What is AI?',
   'AI, 머신러닝, 딥러닝의 개념 구분과 바이오의약품 분야의 AI 활용 사례를 학습합니다. Casgevy, AlphaFold 3 등 최신 사례를 다룹니다.',
   '["AI/ML/DL 개념과 포함 관계 이해","바이오 AI 활용 사례 파악","Casgevy 사례 분석","2025년 FDA AI 가이던스 이해","바이오 전문가의 역할 변화 인식"]',
   120, 'beginner',
   'https://colab.research.google.com/github/example/aibio-ch1/blob/main/intro.ipynb',
   'https://www.youtube.com/embed/aircAruvnKk'),

  (2, 1, 2, 2, '머신러닝의 기본 원리', 'ML Fundamentals',
   '지도학습/비지도학습/강화학습의 원리와 훈련-검증-테스트 프로세스, 과적합 방지 전략을 학습합니다.',
   '["지도/비지도/강화학습의 차이 이해","훈련-검증-테스트 세트 분할 원리","K-fold 교차검증 구현","과적합/과소적합 방지 기법","Scikit-learn으로 암 분류 모델 구축"]',
   150, 'beginner',
   'https://colab.research.google.com/github/example/aibio-ch2/blob/main/ml_basics.ipynb',
   'https://www.youtube.com/embed/IHZwWFHWa-w'),

  (3, 1, 3, 3, '주요 ML 알고리즘', 'Key ML Algorithms',
   '회귀분석, 의사결정나무, 랜덤포레스트, SVM 등 핵심 머신러닝 알고리즘을 학습하고 유전자 발현 데이터에 적용합니다.',
   '["선형/로지스틱 회귀 원리 이해","의사결정나무와 랜덤포레스트 활용","SVM과 KNN 알고리즘 이해","앙상블 기법 적용","유전자 발현 데이터 분류"]',
   150, 'beginner',
   'https://colab.research.google.com/github/example/aibio-ch3/blob/main/ml_algorithms.ipynb',
   'https://www.youtube.com/embed/Ilg3gGewQ5U'),

  (4, 1, 4, 4, '딥러닝 입문', 'Deep Learning Intro',
   '인공신경망, CNN, RNN, Transformer 구조를 이해하고 병리 이미지 분류 실습을 진행합니다. 생성형 AI의 바이오 활용도 다룹니다.',
   '["ANN의 기본 구조 이해","CNN으로 이미지 분석","RNN/Transformer로 서열 분석","생성형 AI(LLM, RFdiffusion, MolGAN) 이해","병리 이미지 CNN 분류 실습"]',
   180, 'beginner',
   'https://colab.research.google.com/github/example/aibio-ch4/blob/main/deep_learning.ipynb',
   'https://www.youtube.com/embed/tIeHLnjs5U8'),

  (5, 2, 1, 5, '바이오 데이터의 특징과 전처리', 'Bio Data Preprocessing',
   '바이오 데이터의 고유한 특성(고차원, 결측치, 배치효과)을 이해하고 정규화, 차원축소, 시각화 기법을 학습합니다.',
   '["바이오 데이터 특성 이해","정규화와 스케일링 적용","결측치 처리 전략","PCA/t-SNE/UMAP 차원축소","RNA-seq 데이터 시각화"]',
   150, 'intermediate',
   'https://colab.research.google.com/github/example/aibio-ch5/blob/main/preprocessing.ipynb',
   'https://www.youtube.com/embed/FgakZw6K1QQ'),

  (6, 2, 2, 6, '바이오데이터베이스와 활용', 'Bio Databases',
   'GenBank, PubMed, GEO, UniProt, PDB 등 주요 바이오데이터베이스의 구조를 이해하고 Python/API로 자동화된 데이터 수집을 실습합니다.',
   '["NCBI/UniProt/PDB 데이터베이스 이해","Biopython으로 Entrez 검색","GEOparse로 발현 데이터 분석","FAIR 원칙 적용","API 기반 데이터 수집 자동화"]',
   180, 'intermediate',
   'https://colab.research.google.com/github/example/aibio-ch6/blob/main/biodatabases.ipynb',
   'https://www.youtube.com/embed/jCNe1XjCoEo'),

  (7, 3, 1, 7, '단백질 구조 예측과 AI', 'Protein Structure Prediction',
   'AlphaFold 3, RFdiffusion2, ESM-3를 활용한 단백질-리간드 복합체 구조 예측과 de novo 단백질 설계를 실습합니다.',
   '["AlphaFold 3 아키텍처 이해","RFdiffusion2로 de novo 단백질 설계","ESM-3로 구조/기능 동시 예측","구조 기반 신약 타겟 발굴","가상 스크리닝 파이프라인 구축"]',
   240, 'advanced',
   'https://colab.research.google.com/github/google-deepmind/alphafold3/blob/main/notebooks/alphafold_colab.ipynb',
   'https://www.youtube.com/embed/gg7WjuFs8F4'),

  (8, 3, 2, 8, '유전자 치료제 파이프라인 실습', 'Gene Therapy Pipeline',
   'CRISPR gRNA 설계, On/Off-target 예측, AAV 벡터 최적화, FDA AI 가이던스에 따른 규제 문서화를 실습하는 최종 프로젝트입니다.',
   '["DeepSpCas9로 gRNA 설계","CRISPRon/Elevation으로 효율 예측","AAV 벡터 디지털 트윈 구축","FDA AI 가이던스 문서화","최종 프로젝트: AI 파이프라인 구축"]',
   300, 'advanced',
   'https://colab.research.google.com/github/example/aibio-ch8/blob/main/gene_therapy.ipynb',
   'https://www.youtube.com/embed/UKA8HBd25Io');

-- Lessons (각 챕터당 이론/코드/실습)
INSERT OR IGNORE INTO lessons (chapter_id, order_num, title, type, content, code_snippet, duration_minutes) VALUES
  -- 제1장
  (1, 1, 'AI/ML/DL 개념과 포함 관계', 'theory',
   '<h3>AI, ML, DL의 관계</h3><p>인공지능(AI)은 인간의 지능을 모방하는 모든 기술을 포괄하는 상위 개념입니다. 머신러닝(ML)은 데이터로부터 패턴을 학습하는 AI의 한 분야이며, 딥러닝(DL)은 여러 층의 신경망을 활용하는 ML의 하위 분야입니다.</p><p><strong>AI ⊃ ML ⊃ DL</strong>의 포함 관계가 성립하며, 2012년 AlexNet 이후 딥러닝이 AI 혁신의 핵심 동력이 되었습니다.</p>', NULL, 20),
  (1, 2, '바이오 분야 AI 활용 사례', 'theory',
   '<h3>주요 사례</h3><ul><li><strong>AlphaFold 3</strong>: 단백질-리간드 복합체 3D 구조 예측 (2024 노벨화학상)</li><li><strong>Atomwise</strong>: 가상 스크리닝으로 후보물질 발굴</li><li><strong>DeepSpCas9</strong>: CRISPR gRNA 설계 최적화</li><li><strong>Casgevy</strong>: 세계 최초 FDA 승인(2023) CRISPR 유전자 치료제</li></ul>', NULL, 25),
  (1, 3, '환경 설정 및 기초 실습', 'code',
   '<p>학습 환경을 확인하고 Python으로 간단한 바이오 데이터를 다뤄봅니다.</p>',
   '# 라이브러리 임포트\nimport numpy as np\nimport pandas as pd\n\n# 간단한 유전자 발현 데이터\ngenes = [''BRCA1'', ''TP53'', ''EGFR'', ''KRAS'']\nexpression = np.array([5.2, 3.8, 7.1, 2.4])\ndf = pd.DataFrame({''gene'': genes, ''expression'': expression})\nprint(df)\nprint(f"평균 발현량: {df.expression.mean():.2f}")', 30),

  -- 제2장
  (2, 1, '지도/비지도/강화학습', 'theory',
   '<h3>학습 방법 3가지</h3><ul><li><strong>지도학습</strong>: 정답(label)이 있는 데이터로 학습 (분류, 회귀)</li><li><strong>비지도학습</strong>: 레이블 없이 패턴 발견 (클러스터링, 차원축소)</li><li><strong>강화학습</strong>: 보상 기반 시행착오 학습 (세포 배양 최적화)</li></ul>', NULL, 25),
  (2, 2, '훈련/검증/테스트 분할', 'theory',
   '<h3>데이터 분할 전략</h3><p>일반적으로 <strong>Train(60~70%) / Validation(15~20%) / Test(15~20%)</strong>로 분할합니다. K-fold 교차검증은 작은 데이터셋에서 모델 안정성을 높입니다.</p>', NULL, 20),
  (2, 3, 'Scikit-learn 암 분류 실습', 'code',
   '<p>유전자 발현 데이터로 암 분류 모델을 구축합니다.</p>',
   'from sklearn.datasets import load_breast_cancer\nfrom sklearn.model_selection import train_test_split\nfrom sklearn.ensemble import RandomForestClassifier\nfrom sklearn.metrics import accuracy_score\n\nX, y = load_breast_cancer(return_X_y=True)\nX_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)\n\nmodel = RandomForestClassifier(n_estimators=100, random_state=42)\nmodel.fit(X_train, y_train)\npred = model.predict(X_test)\nprint(f"Accuracy: {accuracy_score(y_test, pred):.3f}")', 45),

  -- 제3장
  (3, 1, '회귀와 분류 알고리즘', 'theory',
   '<h3>핵심 알고리즘</h3><ul><li>선형 회귀, 로지스틱 회귀</li><li>의사결정나무 (Decision Tree)</li><li>랜덤포레스트 (앙상블)</li><li>SVM (Support Vector Machine)</li></ul>', NULL, 30),
  (3, 2, '유전자 발현 데이터 분류', 'code',
   '<p>TCGA 유사 데이터로 모델 성능을 비교합니다.</p>',
   'from sklearn.svm import SVC\nfrom sklearn.tree import DecisionTreeClassifier\nfrom sklearn.ensemble import RandomForestClassifier\n\nmodels = {\n    ''Decision Tree'': DecisionTreeClassifier(),\n    ''Random Forest'': RandomForestClassifier(n_estimators=100),\n    ''SVM'': SVC(kernel=''rbf'')\n}\nfor name, model in models.items():\n    model.fit(X_train, y_train)\n    score = model.score(X_test, y_test)\n    print(f"{name}: {score:.3f}")', 40),

  -- 제4장
  (4, 1, '신경망의 구조', 'theory',
   '<h3>ANN → CNN → RNN → Transformer</h3><p>인공신경망(ANN)은 입력-은닉-출력층 구조로, CNN은 이미지 특화(병리 이미지), RNN은 서열 특화, Transformer는 자기-주의 메커니즘으로 단백질 서열 분석에 혁신을 가져왔습니다.</p>', NULL, 30),
  (4, 2, '생성형 AI와 바이오', 'theory',
   '<h3>바이오 생성형 AI</h3><ul><li><strong>LLM</strong>: GPT-4, Claude (연구 보조)</li><li><strong>RFdiffusion</strong>: de novo 단백질 설계</li><li><strong>MolGAN</strong>: 분자 생성</li></ul>', NULL, 25),
  (4, 3, 'CNN 병리이미지 분류', 'code',
   '<p>PyTorch로 간단한 CNN 모델을 구현합니다.</p>',
   'import torch\nimport torch.nn as nn\n\nclass SimpleCNN(nn.Module):\n    def __init__(self, num_classes=2):\n        super().__init__()\n        self.conv1 = nn.Conv2d(3, 32, 3, padding=1)\n        self.pool = nn.MaxPool2d(2, 2)\n        self.conv2 = nn.Conv2d(32, 64, 3, padding=1)\n        self.fc = nn.Linear(64 * 56 * 56, num_classes)\n    def forward(self, x):\n        x = self.pool(torch.relu(self.conv1(x)))\n        x = self.pool(torch.relu(self.conv2(x)))\n        return self.fc(x.view(x.size(0), -1))\n\nmodel = SimpleCNN()\nprint(model)', 50),

  -- 제5장
  (5, 1, '바이오 데이터 특성', 'theory',
   '<h3>바이오 데이터의 5가지 특성</h3><ol><li>고차원성 (유전자 20,000+ 특성)</li><li>샘플 수 부족 (n << p 문제)</li><li>결측치 빈번</li><li>클래스 불균형</li><li>배치 효과(Batch Effect)</li></ol>', NULL, 25),
  (5, 2, 'RNA-seq 데이터 전처리', 'code',
   '<p>정규화부터 차원 축소까지의 파이프라인을 실습합니다.</p>',
   'import pandas as pd\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.decomposition import PCA\n\n# 가상 RNA-seq 데이터 (샘플 x 유전자)\ndata = pd.DataFrame(np.random.rand(100, 500))\n\n# 표준화\nscaler = StandardScaler()\nX_scaled = scaler.fit_transform(data)\n\n# PCA 차원 축소\npca = PCA(n_components=2)\nX_pca = pca.fit_transform(X_scaled)\nprint(f"설명된 분산: {pca.explained_variance_ratio_}")', 40),

  -- 제6장
  (6, 1, '주요 바이오데이터베이스 개요', 'theory',
   '<h3>핵심 바이오 DB</h3><table><tr><th>DB</th><th>용도</th></tr><tr><td>NCBI/GenBank</td><td>핵산 서열</td></tr><tr><td>UniProt</td><td>단백질 서열/기능</td></tr><tr><td>PDB</td><td>3D 구조</td></tr><tr><td>GEO</td><td>유전자 발현</td></tr><tr><td>KEGG</td><td>대사 경로</td></tr><tr><td>TCGA</td><td>암 유전체</td></tr></table>', NULL, 30),
  (6, 2, 'Biopython Entrez 검색', 'code',
   '<p>NCBI에서 논문과 서열 데이터를 자동 수집합니다.</p>',
   'from Bio import Entrez, SeqIO\n\nEntrez.email = "your@email.com"\n\n# PubMed 검색\nhandle = Entrez.esearch(db="pubmed", term="CRISPR AI drug discovery", retmax=5)\nrecord = Entrez.read(handle)\nprint(f"검색된 논문 수: {record[''Count'']}")\n\n# 단백질 서열 다운로드\nhandle = Entrez.efetch(db="protein", id="NP_000509", rettype="fasta")\nrecord = SeqIO.read(handle, "fasta")\nprint(f">{record.id}\\n{record.seq[:50]}...")', 50),

  -- 제7장
  (7, 1, 'AlphaFold 3 아키텍처', 'theory',
   '<h3>AlphaFold 3의 혁신</h3><p>AlphaFold 2는 단백질 단독 구조 예측에 국한되었으나, AlphaFold 3는 <strong>단백질-리간드, 단백질-DNA/RNA, 이온 복합체</strong>까지 예측 가능합니다. Pairformer 아키텍처와 Diffusion 모듈을 결합했습니다.</p>', NULL, 35),
  (7, 2, 'AlphaFold API 구조 예측', 'code',
   '<p>EBI AlphaFold DB에서 구조 정보를 조회합니다.</p>',
   'import requests\n\n# UniProt ID로 AlphaFold 구조 조회\nuniprot_id = "P00533"  # EGFR\nurl = f"https://alphafold.ebi.ac.uk/api/prediction/{uniprot_id}"\nresponse = requests.get(url)\ndata = response.json()[0]\n\nprint(f"Gene: {data[''gene'']}")\nprint(f"Organism: {data[''organismScientificName'']}")\nprint(f"PDB URL: {data[''pdbUrl'']}")\nprint(f"Confidence version: {data[''confidenceVersion'']}")', 60),

  -- 제8장
  (8, 1, 'CRISPR-AI 통합 파이프라인', 'theory',
   '<h3>AI 기반 CRISPR 설계</h3><p>DeepSpCas9 등 딥러닝 모델이 gRNA 효율을 예측하고, Elevation이 Off-target을 평가합니다. AAV 벡터 생산은 디지털 트윈 기반으로 최적화되며, 전 과정이 FDA AI 가이던스(2025)에 따라 문서화되어야 합니다.</p>', NULL, 40),
  (8, 2, '최종 프로젝트: AI 파이프라인', 'practice',
   '<h3>프로젝트 목표</h3><p>특정 질환 타겟 유전자 치료제의 AI 파이프라인을 구축합니다.</p><ol><li>타겟 유전자 선정 및 UniProt/PDB 정보 수집</li><li>AlphaFold로 구조 예측</li><li>DeepSpCas9로 gRNA 설계</li><li>Off-target 예측 및 규제 문서화</li><li>발표 자료 제출</li></ol>',
   '# 최종 프로젝트 템플릿\nproject_name = "Huntington Disease Gene Therapy"\ntarget_gene = "HTT"\n\n# 1. 타겟 정보 수집\n# target_info = fetch_uniprot(target_gene)\n\n# 2. 구조 예측\n# structure = alphafold_predict(target_info.sequence)\n\n# 3. gRNA 설계\n# grnas = deepspcas9_design(target_info.cds)\n\n# 4. Off-target 평가\n# safety = elevation_score(grnas)\n\nprint("프로젝트 시작: ", project_name)', 120);

-- 퀴즈 (각 챕터 1개)
INSERT OR IGNORE INTO quizzes (id, chapter_id, title, description, passing_score, time_limit_minutes) VALUES
  (1, 1, '제1장 퀴즈: AI 개념 이해', 'AI, ML, DL의 개념과 바이오 활용 사례에 대한 이해도를 점검합니다.', 60, 20),
  (2, 2, '제2장 퀴즈: ML 원리', '머신러닝의 기본 원리와 데이터 분할에 대한 이해도를 점검합니다.', 60, 20),
  (3, 3, '제3장 퀴즈: ML 알고리즘', '주요 ML 알고리즘에 대한 이해도를 점검합니다.', 60, 20),
  (4, 4, '제4장 퀴즈: 딥러닝', '신경망 구조와 생성형 AI에 대한 이해도를 점검합니다.', 60, 20),
  (5, 5, '제5장 퀴즈: 전처리', '바이오 데이터 전처리와 차원축소에 대한 이해도를 점검합니다.', 60, 20),
  (6, 6, '제6장 퀴즈: 바이오DB', '바이오데이터베이스와 Python API 활용에 대한 이해도를 점검합니다.', 60, 20),
  (7, 7, '제7장 퀴즈: 단백질 구조', 'AlphaFold와 단백질 구조 예측에 대한 이해도를 점검합니다.', 70, 25),
  (8, 8, '제8장 퀴즈: 유전자 치료제', 'CRISPR-AI 파이프라인과 FDA 규제에 대한 이해도를 점검합니다.', 70, 25);

-- 퀴즈 문제 (제1장 샘플 5문제)
INSERT OR IGNORE INTO quiz_questions (quiz_id, order_num, question, question_type, options, correct_answer, explanation, points) VALUES
  (1, 1, 'AI, ML, DL의 포함 관계로 올바른 것은?', 'multiple_choice',
   '["AI ⊂ ML ⊂ DL","DL ⊂ ML ⊂ AI","ML ⊂ DL ⊂ AI","AI = ML = DL"]',
   '1', 'AI가 가장 넓은 개념이고, ML은 AI의 하위, DL은 ML의 하위 분야입니다.', 20),
  (1, 2, '2023년 FDA 승인을 받은 세계 최초의 CRISPR 유전자 치료제는?', 'multiple_choice',
   '["Casgevy","Luxturna","Kymriah","Zolgensma"]',
   '0', 'Casgevy는 2023년 12월 FDA가 승인한 CRISPR 기반 겸상적혈구병 치료제입니다.', 20),
  (1, 3, '단백질-리간드 복합체 구조를 예측할 수 있는 AI 모델은?', 'multiple_choice',
   '["AlphaFold 2","AlphaFold 3","RoseTTAFold","ESM-2"]',
   '1', 'AlphaFold 3는 2024년 발표되어 단백질-리간드/DNA/RNA 복합체까지 예측 가능합니다.', 20),
  (1, 4, '2024년 노벨화학상과 관련된 AI 모델은?', 'multiple_choice',
   '["GPT-4","AlphaFold","AlphaGo","Stable Diffusion"]',
   '1', 'AlphaFold 개발자 David Baker, Demis Hassabis, John Jumper가 수상했습니다.', 20),
  (1, 5, '바이오 AI 활용 사례로 옳지 않은 것은?', 'multiple_choice',
   '["AlphaFold: 단백질 구조 예측","DeepSpCas9: gRNA 설계","Atomwise: 가상 스크리닝","TensorFlow: 생체 신호 분석"]',
   '3', 'TensorFlow는 특정 바이오 응용이 아닌 범용 딥러닝 프레임워크입니다.', 20);

-- 제2장 퀴즈 문제
INSERT OR IGNORE INTO quiz_questions (quiz_id, order_num, question, question_type, options, correct_answer, explanation, points) VALUES
  (2, 1, '지도학습과 비지도학습의 가장 큰 차이는?', 'multiple_choice',
   '["데이터 양","레이블(정답)의 유무","모델의 복잡도","학습 시간"]',
   '1', '지도학습은 레이블이 있는 데이터로, 비지도학습은 레이블 없이 학습합니다.', 20),
  (2, 2, '훈련 데이터에서만 성능이 좋고 테스트에서 나쁜 현상은?', 'multiple_choice',
   '["과소적합","과적합","정적합","비적합"]',
   '1', '과적합(Overfitting)은 모델이 훈련 데이터를 암기하는 현상입니다.', 20),
  (2, 3, 'K-fold 교차검증의 K=5인 경우, 데이터를 몇 부분으로 나누는가?', 'multiple_choice',
   '["2","5","10","100"]',
   '1', 'K=5이면 데이터를 5개 부분으로 나누고 5번 학습/검증을 반복합니다.', 20),
  (2, 4, '과적합을 방지하는 방법이 아닌 것은?', 'multiple_choice',
   '["Dropout","정규화","모델 복잡도 증가","조기 종료"]',
   '2', '모델 복잡도를 증가시키면 오히려 과적합이 심해집니다.', 20),
  (2, 5, '일반적인 데이터 분할 비율은?', 'multiple_choice',
   '["50:25:25","70:15:15","90:5:5","33:33:34"]',
   '1', '일반적으로 Train 70% / Val 15% / Test 15% 비율을 사용합니다.', 20);

-- 강사 / 멘토
INSERT OR IGNORE INTO instructors (name, title, affiliation, bio, specialty, is_mentor, order_num) VALUES
  ('김바이오', '교수', '서울대학교 생명공학부', '단백질 구조 예측 분야 전문가. AlphaFold 공동연구 경험 보유. 바이오 AI 응용 연구 15년.', '단백질 구조, AlphaFold, 신약개발', 0, 1),
  ('이딥러닝', '부교수', 'KAIST 바이오및뇌공학과', '딥러닝과 의료 영상 분석 전문. Google Brain 방문연구원 경력.', '딥러닝, CNN, 의료영상', 0, 2),
  ('박지놈', '박사', '한국생명공학연구원(KRIBB)', 'CRISPR 유전자 치료제 개발 전문. Casgevy 국내 임상 참여.', 'CRISPR, 유전자치료', 0, 3),
  ('최멘토', 'CTO', '바이오AI스타트업 GenoMind', 'AI 신약개발 플랫폼 창업. 시리즈 B 투자 유치. 산업체 멘토링 전담.', 'AI 신약개발, 창업', 1, 4),
  ('정시니어', '수석연구원', '셀트리온 바이오마커팀', '바이오의약품 품질관리에 AI 도입. 10년 이상 산업 경험.', '바이오제약, 품질관리 AI', 1, 5);

-- FAQ
INSERT OR IGNORE INTO faqs (category, question, answer, order_num) VALUES
  ('general', '수강 자격이 어떻게 되나요?',
   '바이오(생명과학, 의학, 약학, 생명공학 등) 전공 학부 수준의 기초 지식이 있으신 분이라면 누구나 수강 가능합니다. Python 기초가 있으면 실습에 유리하지만, 선수 과정을 통해 보충 학습이 가능합니다.', 1),
  ('general', '수료 기준은 무엇인가요?',
   '각 챕터 퀴즈 60점 이상(7~8장은 70점 이상), 전체 학습 진도율 80% 이상, 최종 프로젝트 제출 완료 시 수료 인증서가 발급됩니다.', 2),
  ('curriculum', '모든 모듈을 순서대로 수강해야 하나요?',
   '모듈 1(AI 기초)은 필수 선수 과정이며, 모듈 2와 3은 관심 분야에 따라 선택 수강이 가능합니다. 단, 모듈 3은 모듈 1, 2의 내용을 전제로 합니다.', 3),
  ('curriculum', '실습은 어떻게 진행되나요?',
   'Google Colab 연동으로 브라우저에서 바로 Python 실습을 진행합니다. 별도 개발 환경 설치가 필요 없습니다. 모든 실습 코드와 데이터는 강의실 페이지에서 원클릭으로 실행 가능합니다.', 4),
  ('payment', '수강료 환불이 가능한가요?',
   '수강 시작 후 7일 이내이며 학습 진도 20% 미만인 경우 전액 환불 가능합니다. 이후에는 소비자보호법에 따라 비례 환불됩니다.', 5),
  ('payment', '기업 단체 수강 할인이 있나요?',
   '10인 이상 단체 수강 시 15%, 30인 이상 25% 할인을 제공합니다. 기업 맞춤형 커리큘럼 구성도 가능하니 상담 문의 바랍니다.', 6),
  ('technical', '지원하는 브라우저는 무엇인가요?',
   'Chrome, Edge, Safari, Firefox 최신 2개 버전을 공식 지원합니다. 모바일/태블릿에서도 완전 반응형으로 학습 가능합니다.', 7),
  ('certificate', '수료증은 어떻게 발급되나요?',
   '수료 기준 충족 시 고유 인증번호가 부여된 PDF 수료증이 자동 발급됩니다. 디지털 배지 형태로 LinkedIn에 공유할 수도 있습니다.', 8);

-- 코스 (전체/모듈별)
INSERT OR IGNORE INTO courses (id, title, slug, description, course_type, module_id, price, capacity, start_date, end_date, status, cohort) VALUES
  (1, 'AI-BIO 융합 교육 전체 과정 (2026년 1기)', 'full-2026-1', '모듈 1~3 전체를 포함하는 14주 집중 과정. 수료 인증서 발급.', 'full', NULL, 1500000, 100, '2026-05-01', '2026-08-15', 'open', '2026-1기'),
  (2, '모듈 1만 수강: AI 기초', 'module-1-2026-1', 'AI 기초 개념부터 딥러닝 입문까지 (4주)', 'module', 1, 500000, 50, '2026-05-01', '2026-05-28', 'open', '2026-1기'),
  (3, '모듈 2만 수강: 바이오데이터', 'module-2-2026-1', '바이오 데이터 전처리와 DB 활용 (4주)', 'module', 2, 500000, 50, '2026-06-01', '2026-06-28', 'open', '2026-1기'),
  (4, '모듈 3만 수강: 실전 응용', 'module-3-2026-1', 'AlphaFold와 CRISPR 파이프라인 실습 (6주)', 'module', 3, 700000, 30, '2026-07-01', '2026-08-15', 'open', '2026-1기');

-- 샘플 등록 (student 계정을 전체 과정에 등록)
INSERT OR IGNORE INTO enrollments (user_id, course_id, status, payment_status, payment_amount, approved_at) VALUES
  (3, 1, 'approved', 'paid', 1500000, CURRENT_TIMESTAMP),
  (4, 2, 'approved', 'paid', 500000, CURRENT_TIMESTAMP);

-- 샘플 진도 (student가 1, 2장 완료, 3장 진행중)
INSERT OR IGNORE INTO progress (user_id, chapter_id, lesson_id, status, progress_percent, completed_at) VALUES
  (3, 1, NULL, 'completed', 100, CURRENT_TIMESTAMP),
  (3, 2, NULL, 'completed', 100, CURRENT_TIMESTAMP),
  (3, 3, NULL, 'in_progress', 45, NULL);

-- 샘플 게시글
INSERT OR IGNORE INTO posts (user_id, chapter_id, category, title, content, view_count) VALUES
  (3, 1, 'qna', 'AlphaFold 3와 2의 가장 큰 차이는 무엇인가요?', '강의 초반에 간단히 언급되었는데, 좀 더 자세한 비교가 궁금합니다. 특히 복합체 예측 기능이 어느 정도 실용성이 있는지 알고 싶어요.', 42),
  (4, NULL, 'free', '스터디 그룹 모집: 서울 강남', '모듈 2를 함께 공부할 오프라인 스터디 그룹을 모집합니다. 매주 토요일 오후 강남역 근처 카페에서 진행 예정입니다.', 28),
  (2, 6, 'qna', 'Biopython 설치 오류 해결방법', 'Windows에서 Biopython 설치 시 발생하는 가장 흔한 오류와 해결 방법을 정리해두었습니다. 참고하세요.', 156),
  (3, NULL, 'showcase', '최종 프로젝트: 파킨슨병 LRRK2 타겟 파이프라인', '모듈 3 최종 프로젝트로 파킨슨병 타겟 LRRK2에 대한 AI 파이프라인을 구축했습니다. AlphaFold 구조 예측부터 gRNA 설계까지 전 과정을 공유합니다.', 89);

-- 샘플 댓글
INSERT OR IGNORE INTO comments (post_id, user_id, content, is_accepted) VALUES
  (1, 2, 'AlphaFold 3는 단백질 단독이 아닌 단백질-리간드, 단백질-DNA/RNA 복합체, 이온까지 예측 가능한 것이 가장 큰 차이입니다. 신약 개발에서 결합 부위 예측이 가능해져 실용성이 크게 높아졌어요.', 1),
  (1, 4, '저도 궁금했는데 답변 감사합니다!', 0),
  (3, 3, '덕분에 설치 성공했습니다. 감사해요!', 0);
