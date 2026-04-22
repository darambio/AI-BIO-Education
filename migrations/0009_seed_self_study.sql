-- 학습 트랙 4개
INSERT OR IGNORE INTO study_tracks (code, title, subtitle, description, icon, color, level, estimated_hours, order_num) VALUES
  ('python-bio',  'Python for Bio',        '바이오 데이터 분석을 위한 Python',    '변수·리스트·함수부터 pandas·numpy까지 바이오 데이터 중심으로 배우는 Python 기초.', 'fa-python',      'from-blue-500 to-cyan-500',   '초급', 8,  1),
  ('ml-essential','Machine Learning 핵심', '바이오에 바로 쓰는 머신러닝 개념',   '분류·회귀·클러스터링 알고리즘을 인터랙티브 시각화로 학습합니다.',                 'fa-brain',       'from-purple-500 to-pink-500', '중급', 12, 2),
  ('bio-data',    'Bio 데이터베이스 실습', 'NCBI·UniProt·KEGG 활용',             'BioPython으로 서열을 가져오고 분석·시각화하는 과정을 단계별로 실습합니다.',        'fa-dna',         'from-emerald-500 to-teal-500','중급', 10, 3),
  ('ai-applied',  'AI 응용',              'AlphaFold·CRISPR·유전자 치료 AI',    '최신 AI 바이오 응용 사례를 논문과 함께 깊이 이해합니다.',                          'fa-microscope',  'from-amber-500 to-orange-500','고급', 14, 4);

-- ============================================================
-- 모듈 1-1: Python 기초 (Python for Bio 트랙)
-- ============================================================
INSERT OR IGNORE INTO study_modules (track_id, order_num, title, subtitle, description, estimated_minutes, icon, content_json) VALUES
  (1, 1, 'Python 변수와 자료형', '첫걸음: 유전자 이름 저장하기', 'Python의 변수·문자열·숫자·리스트를 바이오 데이터 예제로 익혀봅니다.', 25, 'fa-code', json('[
    {"type":"reading","title":"변수란?","body":"<p>Python에서 변수는 데이터를 담는 상자입니다. 바이오 연구에서 유전자 이름, 발현값, 서열 길이 등을 저장할 때 변수를 씁니다.</p><p><code>=</code> 기호로 값을 대입합니다. 예: <code>gene = \"BRCA1\"</code></p>"},
    {"type":"code","title":"실행해 보기","instruction":"아래 코드를 실행해서 출력 결과를 확인하세요.","starter":"gene_name = \"BRCA1\"\nexpression = 5.2\nprint(f\"유전자: {gene_name}, 발현값: {expression}\")","expected_output_contains":"BRCA1"},
    {"type":"fill_blank","title":"빈칸 채우기","instruction":"유전자 TP53의 발현값을 3.8로 저장하는 코드를 완성하세요.","template":"gene = ___\nexpression = ___","blanks":[{"id":"a","answer":"\"TP53\"","alternatives":["''TP53''","\"TP53\""]},{"id":"b","answer":"3.8"}]},
    {"type":"mcq","title":"개념 확인","question":"다음 중 유효한 Python 변수명은?","options":[{"id":"a","text":"2gene"},{"id":"b","text":"gene_name"},{"id":"c","text":"gene-name"},{"id":"d","text":"class"}],"correct":"b","explanation":"변수명은 문자나 _로 시작해야 하고, 예약어(class)는 사용할 수 없습니다."},
    {"type":"code","title":"직접 작성","instruction":"변수 ``genes`` 에 [\"BRCA1\", \"TP53\", \"EGFR\"] 리스트를 저장하고 출력하세요.","starter":"# 여기에 코드를 작성하세요\n","expected_output_contains":"BRCA1"},
    {"type":"reflection","title":"학습 정리","prompt":"오늘 배운 개념을 한 문장으로 요약해 보세요."}
  ]'));

-- 모듈 1-2: 리스트와 반복문
INSERT OR IGNORE INTO study_modules (track_id, order_num, title, subtitle, description, estimated_minutes, icon, content_json) VALUES
  (1, 2, '리스트와 반복문', '유전자 리스트 다루기', 'for 문으로 여러 유전자의 발현값을 일괄 처리하는 방법을 배웁니다.', 30, 'fa-list', json('[
    {"type":"reading","title":"리스트와 for 문","body":"<p>리스트는 여러 값을 순서대로 모아둔 자료구조입니다.</p><pre>genes = [\"BRCA1\", \"TP53\", \"EGFR\"]\nfor g in genes:\n    print(g)</pre>"},
    {"type":"code","title":"발현값 평균 계산","instruction":"리스트의 평균을 구하세요.","starter":"exprs = [5.2, 3.8, 7.1, 2.4, 6.0]\navg = sum(exprs) / len(exprs)\nprint(f\"평균 발현값: {avg}\")","expected_output_contains":"평균 발현값"},
    {"type":"drag_order","title":"코드 순서 맞추기","instruction":"각 유전자의 발현값을 출력하는 올바른 순서를 만드세요.","items":[{"id":"1","text":"genes = [\"BRCA1\", \"TP53\"]"},{"id":"2","text":"exprs = [5.2, 3.8]"},{"id":"3","text":"for i in range(len(genes)):"},{"id":"4","text":"    print(f\"{genes[i]}: {exprs[i]}\")"}],"correct_order":["1","2","3","4"]},
    {"type":"mcq","title":"range() 이해","question":"range(5) 는 어떤 값들을 생성합니까?","options":[{"id":"a","text":"1, 2, 3, 4, 5"},{"id":"b","text":"0, 1, 2, 3, 4"},{"id":"c","text":"0, 1, 2, 3, 4, 5"},{"id":"d","text":"5"}],"correct":"b","explanation":"range(n)은 0부터 n-1까지의 정수를 생성합니다."},
    {"type":"code","title":"발현값 필터링","instruction":"발현값이 5.0 이상인 유전자만 출력하세요.","starter":"genes = [\"BRCA1\", \"TP53\", \"EGFR\", \"KRAS\"]\nexprs = [5.2, 3.8, 7.1, 2.4]\n\n# 여기에 코드 작성\n","expected_output_contains":"BRCA1"}
  ]'));

-- 모듈 1-3: 함수와 판다스 입문
INSERT OR IGNORE INTO study_modules (track_id, order_num, title, subtitle, description, estimated_minutes, icon, content_json) VALUES
  (1, 3, '함수와 pandas 맛보기', '재사용 가능한 분석 코드', '함수 정의·pandas DataFrame 기초로 유전자 데이터를 표로 다룹니다.', 35, 'fa-table', json('[
    {"type":"reading","title":"함수로 재사용성 높이기","body":"<p>자주 쓰는 연산은 함수로 만들어 재사용합니다.</p><pre>def normalize(values):\n    total = sum(values)\n    return [v/total for v in values]</pre>"},
    {"type":"code","title":"함수 작성 실습","instruction":"최대 발현값을 반환하는 함수 max_expression(values)를 작성하세요.","starter":"def max_expression(values):\n    # 여기에 코드 작성\n    pass\n\nprint(max_expression([5.2, 3.8, 7.1, 2.4]))","expected_output_contains":"7.1"},
    {"type":"reading","title":"pandas DataFrame","body":"<p>pandas는 엑셀 시트처럼 데이터를 다루는 라이브러리입니다.</p><pre>import pandas as pd\ndf = pd.DataFrame({\n    \"gene\": [\"BRCA1\",\"TP53\"],\n    \"expr\": [5.2, 3.8]\n})</pre>"},
    {"type":"fill_blank","title":"DataFrame 생성","instruction":"아래 DataFrame 생성 코드의 빈칸을 채우세요.","template":"import pandas as ___\ndf = pd.___({\"gene\":[\"BRCA1\"],\"expr\":[5.2]})","blanks":[{"id":"a","answer":"pd"},{"id":"b","answer":"DataFrame"}]},
    {"type":"mcq","title":"pandas 이해","question":"DataFrame에서 ''gene'' 컬럼만 선택하는 올바른 구문은?","options":[{"id":"a","text":"df.gene[0]"},{"id":"b","text":"df[\"gene\"]"},{"id":"c","text":"df(gene)"},{"id":"d","text":"df->gene"}],"correct":"b","explanation":"대괄호와 문자열 키로 컬럼을 선택합니다."}
  ]'));

-- ============================================================
-- 모듈 2-1: ML 핵심 — 지도학습 개념
-- ============================================================
INSERT OR IGNORE INTO study_modules (track_id, order_num, title, subtitle, description, estimated_minutes, icon, content_json) VALUES
  (2, 1, '지도학습의 기본', '분류 vs 회귀 이해하기', '머신러닝의 큰 두 줄기인 분류와 회귀를 암 진단/발현량 예측 예제로 학습합니다.', 25, 'fa-chart-scatter', json('[
    {"type":"reading","title":"지도학습이란?","body":"<p>입력(X)과 정답(y) 쌍으로 모델을 학습시키는 방법입니다.</p><ul><li><b>분류(Classification)</b>: 암/정상, 악성/양성처럼 범주 예측</li><li><b>회귀(Regression)</b>: 발현값·생존기간처럼 숫자 예측</li></ul>"},
    {"type":"mcq","title":"개념 확인","question":"환자의 유전자 발현값을 보고 암 여부(0/1)를 예측하는 문제는?","options":[{"id":"a","text":"분류"},{"id":"b","text":"회귀"},{"id":"c","text":"클러스터링"},{"id":"d","text":"차원 축소"}],"correct":"a","explanation":"예측값이 범주(0/1)이므로 분류 문제입니다."},
    {"type":"mcq","title":"개념 확인 2","question":"특정 약물의 유효 농도(mg/L)를 예측하는 것은?","options":[{"id":"a","text":"분류"},{"id":"b","text":"회귀"},{"id":"c","text":"강화학습"},{"id":"d","text":"비지도학습"}],"correct":"b","explanation":"연속된 수치를 예측하므로 회귀입니다."},
    {"type":"code","title":"scikit-learn 맛보기","instruction":"간단한 선형 회귀를 실행해 보세요.","starter":"# 참고: sandbox 용 데모\nimport numpy as np\nX = np.array([[1],[2],[3],[4]])\ny = np.array([2.1, 4.0, 6.2, 7.9])\n# y ≈ 2x\nslope = np.polyfit(X.flatten(), y, 1)[0]\nprint(f\"기울기(slope): {slope:.2f}\")","expected_output_contains":"slope"},
    {"type":"drag_order","title":"ML 파이프라인 순서","instruction":"일반적인 ML 파이프라인의 순서를 맞춰보세요.","items":[{"id":"1","text":"데이터 수집"},{"id":"2","text":"전처리·특성 추출"},{"id":"3","text":"모델 학습"},{"id":"4","text":"평가·검증"},{"id":"5","text":"배포"}],"correct_order":["1","2","3","4","5"]}
  ]'));

-- 모듈 2-2: 분류 알고리즘 실습
INSERT OR IGNORE INTO study_modules (track_id, order_num, title, subtitle, description, estimated_minutes, icon, content_json) VALUES
  (2, 2, '분류 알고리즘: 로지스틱 회귀', '암 진단 이진 분류 미니 실습', '특성 2개로 구성된 샘플 데이터를 로지스틱 회귀로 분류해봅니다.', 30, 'fa-wave-square', json('[
    {"type":"reading","title":"로지스틱 회귀","body":"<p>시그모이드 함수로 확률(0~1)을 출력하고, 임계값(보통 0.5)을 기준으로 이진 분류합니다.</p><p>공식: σ(z) = 1/(1+e^-z)</p>"},
    {"type":"code","title":"시그모이드 그리기","instruction":"시그모이드 함수의 모양을 확인해 보세요.","starter":"import numpy as np\nz = np.linspace(-5, 5, 11)\ns = 1/(1+np.exp(-z))\nfor zi, si in zip(z, s):\n    bar = \"█\" * int(si*30)\n    print(f\"{zi:+.1f} | {bar} {si:.3f}\")","expected_output_contains":"0.500"},
    {"type":"mcq","title":"임계값","question":"로지스틱 회귀의 임계값 0.5 의미는?","options":[{"id":"a","text":"정확도 50%"},{"id":"b","text":"확률 0.5 이상이면 양성 클래스"},{"id":"c","text":"에포크 50%"},{"id":"d","text":"학습률"}],"correct":"b","explanation":"기본 임계값은 0.5이며, 이 값 이상이면 클래스 1(양성)으로 예측합니다."},
    {"type":"fill_blank","title":"손실 함수","instruction":"이진 분류의 표준 손실 함수 이름을 채우세요.","template":"___ entropy loss","blanks":[{"id":"a","answer":"binary","alternatives":["Binary","cross"]}]},
    {"type":"reflection","title":"정리","prompt":"로지스틱 회귀가 선형 회귀와 다른 핵심 차이 한 가지를 적어보세요."}
  ]'));

-- ============================================================
-- 모듈 3-1: 바이오 데이터 — FASTA 파싱
-- ============================================================
INSERT OR IGNORE INTO study_modules (track_id, order_num, title, subtitle, description, estimated_minutes, icon, content_json) VALUES
  (3, 1, 'FASTA 서열 다루기', 'DNA/단백질 서열 파일 파싱', 'FASTA 형식의 특징을 이해하고 Python으로 직접 파싱해봅니다.', 30, 'fa-file-lines', json('[
    {"type":"reading","title":"FASTA 형식","body":"<p>FASTA는 가장 흔한 생물학 서열 파일입니다. 첫 줄은 <code>&gt;</code>로 시작하는 헤더, 이후 줄은 서열 데이터입니다.</p><pre>&gt;sp|P04637|P53_HUMAN\nMEEPQSDPSVEPPLSQETFSDLWKLL...</pre>"},
    {"type":"code","title":"서열 길이 계산","instruction":"단백질 서열의 길이(아미노산 수)를 구하세요.","starter":"seq = \"MEEPQSDPSVEPPLSQETFSDLWKLL\"\nprint(f\"길이: {len(seq)}\")","expected_output_contains":"길이"},
    {"type":"code","title":"GC content","instruction":"DNA 서열의 GC 비율을 계산하세요.","starter":"dna = \"ATGCGTAAGCTAGCTAG\"\ngc = (dna.count(\"G\") + dna.count(\"C\")) / len(dna) * 100\nprint(f\"GC content: {gc:.1f}%\")","expected_output_contains":"GC content"},
    {"type":"fill_blank","title":"FASTA 헤더","instruction":"FASTA 헤더의 시작 문자는?","template":"___sp|P04637|P53_HUMAN","blanks":[{"id":"a","answer":">","alternatives":["\"&gt;\""]}]},
    {"type":"mcq","title":"서열 해석","question":"다음 DNA 서열의 상보 서열은? 5''-ATGC-3''","options":[{"id":"a","text":"3''-TACG-5''"},{"id":"b","text":"3''-UACG-5''"},{"id":"c","text":"3''-ATGC-5''"},{"id":"d","text":"3''-GCAT-5''"}],"correct":"a","explanation":"A-T, G-C 상보 결합. 5''-ATGC-3''의 상보는 3''-TACG-5''."},
    {"type":"code","title":"역상보 서열","instruction":"DNA 서열의 역상보(reverse complement)를 출력하세요.","starter":"dna = \"ATGCGT\"\ncomplement = {\"A\":\"T\", \"T\":\"A\", \"G\":\"C\", \"C\":\"G\"}\nrc = \"\".join(complement[b] for b in reversed(dna))\nprint(rc)","expected_output_contains":"ACGCAT"}
  ]'));

-- ============================================================
-- 모듈 4-1: AlphaFold 핵심 이해
-- ============================================================
INSERT OR IGNORE INTO study_modules (track_id, order_num, title, subtitle, description, estimated_minutes, icon, content_json) VALUES
  (4, 1, 'AlphaFold가 푼 문제', '단백질 구조 예측의 혁신', '50년 난제였던 단백질 구조 예측을 AlphaFold가 어떻게 해결했는지 이해합니다.', 25, 'fa-atom', json('[
    {"type":"reading","title":"단백질 폴딩 문제","body":"<p>아미노산 서열 → 3D 구조를 예측하는 것은 지난 50년간 생물학 최대 난제였습니다. AlphaFold2(2020)가 <b>CASP14</b> 대회에서 실험 수준 정확도(GDT_TS 92+)를 달성하며 돌파구를 열었습니다.</p>"},
    {"type":"mcq","title":"AlphaFold 핵심","question":"AlphaFold2의 주요 아키텍처는?","options":[{"id":"a","text":"CNN 기반 ResNet"},{"id":"b","text":"RNN/LSTM"},{"id":"c","text":"Evoformer + Structure Module (Transformer 기반)"},{"id":"d","text":"GAN"}],"correct":"c","explanation":"AlphaFold2는 MSA 정보를 처리하는 Evoformer와 3D 좌표를 출력하는 Structure Module로 구성된 Transformer 기반 모델입니다."},
    {"type":"mcq","title":"입력 데이터","question":"AlphaFold는 무엇을 입력으로 받습니까?","options":[{"id":"a","text":"X-ray 회절 이미지"},{"id":"b","text":"아미노산 서열 + MSA + 템플릿"},{"id":"c","text":"NMR 스펙트럼"},{"id":"d","text":"전자현미경 이미지"}],"correct":"b","explanation":"아미노산 서열과 그로부터 추출한 다중서열정렬(MSA), 유사 구조 템플릿을 입력으로 사용합니다."},
    {"type":"drag_order","title":"AlphaFold 파이프라인","instruction":"AlphaFold2 처리 순서를 맞추세요.","items":[{"id":"1","text":"아미노산 서열 입력"},{"id":"2","text":"유전자 데이터베이스 검색 → MSA 구성"},{"id":"3","text":"Evoformer 반복 정제"},{"id":"4","text":"Structure Module 3D 좌표 출력"},{"id":"5","text":"pLDDT 신뢰도 점수 계산"}],"correct_order":["1","2","3","4","5"]},
    {"type":"reading","title":"pLDDT 해석","body":"<p><b>pLDDT</b>(predicted Local Distance Difference Test) 점수는 각 잔기의 예측 신뢰도입니다.</p><ul><li>>90: 매우 높음 (실험 수준)</li><li>70–90: 높음</li><li>50–70: 낮음 (주의)</li><li>&lt;50: 신뢰도 없음 (disorder 가능성)</li></ul>"},
    {"type":"mcq","title":"pLDDT 실전","question":"pLDDT 45인 영역은 어떻게 해석합니까?","options":[{"id":"a","text":"실험과 동등한 신뢰도"},{"id":"b","text":"구조가 없는 disorder 영역일 수 있음"},{"id":"c","text":"항상 틀린 예측"},{"id":"d","text":"알파 헬릭스 확정"}],"correct":"b","explanation":"낮은 pLDDT는 IDR(intrinsically disordered region)이거나 구조가 명확하지 않은 영역을 시사합니다."},
    {"type":"reflection","title":"실생활 응용","prompt":"AlphaFold가 가능하게 한 바이오/의약 응용 사례를 한 가지 적어보세요."}
  ]'));

-- ============================================================
-- 플래시카드 시드 (40장)
-- ============================================================
INSERT OR IGNORE INTO flashcards (track_id, front_text, back_text, hint, category, difficulty) VALUES
  (1, 'list', '순서가 있는 변경 가능한 컬렉션. 예: [1,2,3]', '대괄호', 'python', 1),
  (1, 'dict', '키-값 쌍의 매핑. 예: {"gene":"BRCA1"}', '중괄호', 'python', 1),
  (1, 'tuple', '변경 불가능한 순서 컬렉션. 예: (1,2,3)', '소괄호', 'python', 1),
  (1, 'f-string', '변수를 문자열에 삽입: f"값은 {x}"', '포매팅', 'python', 1),
  (1, 'len()', '컬렉션 길이 반환', '내장 함수', 'python', 1),
  (1, 'range()', '정수 시퀀스 생성', 'for 문에서 주로 사용', 'python', 1),
  (1, 'list comprehension', '[x*2 for x in lst]', '한 줄 리스트 생성', 'python', 2),
  (1, 'pandas DataFrame', '표 형식 데이터 구조', '엑셀 시트 유사', 'python', 2),
  (1, 'numpy array', '벡터화된 숫자 배열', 'ndarray', 'python', 2),
  (1, 'lambda', '익명 함수: lambda x: x+1', '한 줄 함수', 'python', 2),
  (2, 'Classification', '범주를 예측하는 지도학습', '암/정상', 'ml', 1),
  (2, 'Regression', '연속값을 예측하는 지도학습', '발현량 예측', 'ml', 1),
  (2, 'Clustering', '비지도 학습. 유사 샘플을 군집화', 'K-means', 'ml', 1),
  (2, 'Overfitting', '훈련에만 맞춰 일반화 실패', '훈련 정확도 ≫ 검증 정확도', 'ml', 2),
  (2, 'Cross-validation', 'K-fold로 일반화 성능 측정', 'k-fold', 'ml', 2),
  (2, 'Feature engineering', '도메인 지식으로 특성 생성', 'GC content 등', 'ml', 2),
  (2, 'Gradient descent', '손실 함수를 최소화하는 최적화 알고리즘', '기울기 따라 하강', 'ml', 2),
  (2, 'Learning rate', '가중치 업데이트 크기', '너무 크면 발산', 'ml', 2),
  (2, 'Loss function', '예측과 정답의 차이를 수치화', 'MSE, Cross-entropy', 'ml', 2),
  (2, 'Confusion matrix', 'TP/FP/TN/FN 정리표', '분류 평가', 'ml', 2),
  (3, 'FASTA', '>헤더 + 서열의 표준 형식', 'DNA/단백질 파일', 'bio', 1),
  (3, 'PDB', '단백질 3D 좌표 파일', 'Protein Data Bank', 'bio', 1),
  (3, 'BLAST', '서열 유사성 검색 도구', 'NCBI', 'bio', 1),
  (3, 'MSA', '여러 서열의 보존 영역 정렬', 'Multiple Sequence Alignment', 'bio', 2),
  (3, 'GC content', '(G+C)/전체 염기 비율', 'DNA 특성', 'bio', 1),
  (3, 'Gene expression', 'mRNA 또는 단백질 양', 'RNA-seq으로 측정', 'bio', 1),
  (3, 'UniProt', '단백질 기능 주석 DB', 'Swiss-Prot', 'bio', 1),
  (3, 'KEGG', '대사 경로 DB', 'pathway', 'bio', 1),
  (3, 'Reverse complement', '상보 서열의 역순', '5''→3''', 'bio', 2),
  (3, 'Codon', '3염기 단위 → 아미노산 코딩', '개시 codon ATG', 'bio', 1),
  (4, 'AlphaFold', '단백질 구조 예측 AI', 'DeepMind 2020', 'ai_bio', 1),
  (4, 'pLDDT', 'AlphaFold 신뢰도 점수 (0-100)', '90+ 매우 높음', 'ai_bio', 2),
  (4, 'CRISPR-Cas9', '게놈 편집 시스템', 'gRNA 설계', 'ai_bio', 1),
  (4, 'AAV', '유전자 치료 전달 벡터', 'Adeno-Associated Virus', 'ai_bio', 2),
  (4, 'mRNA vaccine', 'mRNA로 면역 유도 백신', 'COVID-19', 'ai_bio', 1),
  (4, 'Evoformer', 'AlphaFold2 핵심 블록', 'MSA Transformer', 'ai_bio', 3),
  (4, 'Structure Module', 'AlphaFold 3D 좌표 출력 모듈', 'invariant point attention', 'ai_bio', 3),
  (4, 'Docking', '단백질-리간드 결합 예측', '약물 설계', 'ai_bio', 2),
  (4, 'DeepVariant', 'Variant calling 딥러닝 도구', 'CNN 기반', 'ai_bio', 2),
  (4, 'AlphaMissense', '단백질 미스센스 변이 영향 예측', '2023 DeepMind', 'ai_bio', 3);


-- ============================================================
-- 데일리 챌린지 시드 (7개)
-- ============================================================
INSERT OR IGNORE INTO daily_challenges (day_code, title, description, category, difficulty, starter_code, expected_output, solution, hint_json, points) VALUES
  ('DAY-001', 'GC content 계산',    'DNA 서열의 GC 비율을 백분율로 출력하세요. 소수점 1자리.', 'python', 1,
    'dna = "ATGCGTAAGCTAGCTAG"
# 여기에 코드 작성
',
    '52.9%',
    'dna = "ATGCGTAAGCTAGCTAG"
gc = (dna.count("G")+dna.count("C"))/len(dna)*100
print(f"{gc:.1f}%")',
    '["count() 메서드 활용","len() 으로 길이","f-string 포매팅 :.1f"]', 10);

INSERT OR IGNORE INTO daily_challenges (day_code, title, description, category, difficulty, starter_code, expected_output, solution, hint_json, points) VALUES
  ('DAY-002', '역상보 서열',        'DNA 서열 "ATGCGT" 의 역상보(reverse complement)를 출력하세요.', 'python', 2,
    'dna = "ATGCGT"
# 힌트: A-T, G-C
',
    'ACGCAT',
    'dna="ATGCGT"
c={"A":"T","T":"A","G":"C","C":"G"}
print("".join(c[b] for b in reversed(dna)))',
    '["dict로 상보 매핑","reversed() 사용","join()으로 문자열 결합"]', 15);

INSERT OR IGNORE INTO daily_challenges (day_code, title, description, category, difficulty, starter_code, expected_output, solution, hint_json, points) VALUES
  ('DAY-003', '평균 발현값',        '유전자 발현값 리스트의 평균을 소수점 2자리로 출력하세요.', 'python', 1,
    'exprs = [5.2, 3.8, 7.1, 2.4, 6.0]
# 평균 계산
',
    '4.90',
    'exprs = [5.2, 3.8, 7.1, 2.4, 6.0]
avg = sum(exprs)/len(exprs)
print(f"{avg:.2f}")',
    '["sum()/len()","f-string :.2f"]', 10);

INSERT OR IGNORE INTO daily_challenges (day_code, title, description, category, difficulty, starter_code, expected_output, solution, hint_json, points) VALUES
  ('DAY-004', '상위 N개 유전자',     '발현값이 높은 상위 2개 유전자명을 출력하세요 (한 줄에 하나씩).', 'python', 2,
    'genes = ["BRCA1","TP53","EGFR","KRAS"]
exprs = [5.2, 3.8, 7.1, 2.4]
',
    'EGFR
BRCA1',
    'genes=["BRCA1","TP53","EGFR","KRAS"]
exprs=[5.2,3.8,7.1,2.4]
pairs=sorted(zip(exprs,genes), reverse=True)[:2]
for e,g in pairs: print(g)',
    '["zip으로 묶기","sorted reverse=True","슬라이싱 [:2]"]', 20);

INSERT OR IGNORE INTO daily_challenges (day_code, title, description, category, difficulty, starter_code, expected_output, solution, hint_json, points) VALUES
  ('DAY-005', 'FASTA 길이',         'FASTA 형식 문자열에서 서열 길이를 구하세요.', 'python', 2,
    'fasta = ">gene1|BRCA1" + chr(10) + "MEEPQSDPSV" + chr(10) + "EPPLSQETF"
',
    '19',
    'fasta = ">gene1|BRCA1" + chr(10) + "MEEPQSDPSV" + chr(10) + "EPPLSQETF"
seq="".join(l for l in fasta.split(chr(10)) if not l.startswith(">"))
print(len(seq))',
    '["chr(10)은 개행 문자","> 로 시작하면 헤더","남은 줄 길이 합"]', 20);

INSERT OR IGNORE INTO daily_challenges (day_code, title, description, category, difficulty, starter_code, expected_output, solution, hint_json, points) VALUES
  ('DAY-006', '간단 분류 정확도',    '예측값과 실제값 리스트의 정확도(%)를 소수점 1자리로 출력.', 'python', 2,
    'y_true = [1,0,1,1,0,1,0,0,1,0]
y_pred = [1,0,1,0,0,1,0,1,1,0]
',
    '80.0%',
    'y_true=[1,0,1,1,0,1,0,0,1,0]
y_pred=[1,0,1,0,0,1,0,1,1,0]
correct = sum(t==p for t,p in zip(y_true,y_pred))
acc = correct/len(y_true)*100
print(f"{acc:.1f}%")',
    '["zip으로 쌍 만들기","t==p sum","백분율"]', 25);

INSERT OR IGNORE INTO daily_challenges (day_code, title, description, category, difficulty, starter_code, expected_output, solution, hint_json, points) VALUES
  ('DAY-007', '코돈 번역',           'DNA 서열 "ATGGCC" 을 아미노산으로 번역 (ATG=M, GCC=A).', 'python', 3,
    'dna = "ATGGCC"
table = {"ATG":"M","GCC":"A","TAA":"*","TAG":"*","TGA":"*"}
',
    'MA',
    'dna="ATGGCC"
table={"ATG":"M","GCC":"A"}
out="".join(table[dna[i:i+3]] for i in range(0,len(dna),3))
print(out)',
    '["range(0, len, 3) 로 3칸씩","슬라이싱 dna[i:i+3]","table로 조회"]', 30);
