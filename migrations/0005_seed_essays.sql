-- Migration 0005: 서술형 문항 시드 (8개 챕터에 각 1문항)
-- 2026-04-22 (v1.3.0)

INSERT OR IGNORE INTO essay_questions (chapter_id, order_num, title, prompt, rubric, reference_answer, min_chars, max_chars, passing_score) VALUES
(1, 1, 'AI와 바이오의 접점 서술',
 'AI가 바이오 연구에 활용될 수 있는 대표적인 응용 사례 2가지를 선정하고, 각 사례에서 AI가 기존 방식 대비 어떤 이점을 제공하는지 서술하세요. (300자 이상)',
 '[{"criterion":"정확성","max":30,"description":"사례와 AI 적용 방식이 사실에 부합하는가"},{"criterion":"완결성","max":30,"description":"2가지 사례를 모두 구체적으로 다루었는가"},{"criterion":"분석력","max":25,"description":"기존 방식 대비 이점을 설득력 있게 제시했는가"},{"criterion":"문장력","max":15,"description":"논리 흐름과 가독성"}]',
 '대표 사례로 (1) AlphaFold를 활용한 단백질 구조 예측 — X-ray 결정학 대비 수개월의 실험 시간을 단축하고 비용을 크게 줄임. (2) 심전도/의료영상 기반 질병 조기 진단 AI — 전문의 수준의 정확도로 대량 스크리닝을 가능하게 함.',
 300, 2000, 70),

(2, 1, '지도학습 vs 비지도학습 비교',
 '지도학습과 비지도학습의 차이를 바이오 데이터 분석 관점에서 설명하고, 각각 적합한 바이오 분야 문제를 1가지씩 제시하세요. (300자 이상)',
 '[{"criterion":"개념 구분","max":30,"description":"라벨 유무·목적 차이를 정확히 설명"},{"criterion":"바이오 예시","max":30,"description":"적절한 바이오 문제 2가지"},{"criterion":"정당성","max":25,"description":"왜 해당 학습 방식이 적합한지 설명"},{"criterion":"문장력","max":15,"description":"가독성"}]',
 '지도학습은 라벨된 데이터로 입력-출력 매핑을 학습(예: 암/정상 분류). 비지도학습은 라벨 없이 구조를 발견(예: 유전자 발현 군집화).',
 300, 2000, 70),

(3, 1, '랜덤 포레스트가 바이오 데이터에 적합한 이유',
 '랜덤 포레스트 알고리즘이 고차원·소규모 바이오 데이터(예: 유전체 데이터)에 자주 사용되는 이유를 최소 3가지 이상 설명하세요. (300자 이상)',
 '[{"criterion":"이론적 근거","max":35,"description":"앙상블·배깅·특성 중요도 등 원리 설명"},{"criterion":"바이오 적합성","max":35,"description":"p>>n, 결측치 강건성 등 특성 반영"},{"criterion":"구체성","max":15,"description":"수치나 사례 언급"},{"criterion":"문장력","max":15,"description":"가독성"}]',
 '1) 앙상블로 과적합에 강함, 2) p>>n 상황에서도 작동, 3) 특성 중요도 제공해 해석성 확보, 4) 결측치·스케일에 덜 민감.',
 300, 2000, 70),

(4, 1, '딥러닝과 전통 ML의 선택 기준',
 '바이오 연구에서 딥러닝을 선택해야 할 때와 전통 머신러닝을 선택해야 할 때의 기준을 데이터 규모·해석성·계산 비용 관점에서 비교 서술하세요. (300자 이상)',
 '[{"criterion":"기준 제시","max":30,"description":"3가지 관점(규모·해석성·비용) 모두 다룸"},{"criterion":"정확성","max":30,"description":"각 관점에서 맞는 판단"},{"criterion":"실무 관점","max":25,"description":"현실 프로젝트 관점 반영"},{"criterion":"문장력","max":15,"description":"가독성"}]',
 '딥러닝: 대규모 이미지/시퀀스 데이터, 패턴이 복잡할 때. 전통 ML: 소량·정형 데이터, 해석성 요구, 계산 자원이 제한적일 때.',
 300, 2000, 70),

(5, 1, '바이오 데이터 전처리의 핵심 단계',
 '유전자 발현 행렬(gene expression matrix)을 머신러닝 입력으로 사용할 때 반드시 거쳐야 할 전처리 단계 3가지를 순서대로 설명하고, 각 단계가 왜 필요한지 서술하세요. (300자 이상)',
 '[{"criterion":"단계 제시","max":30,"description":"정규화·결측치·특성선택 등 3단계 명확"},{"criterion":"이유 설명","max":35,"description":"각 단계의 필요성을 정확히"},{"criterion":"순서 타당성","max":20,"description":"순서가 합리적"},{"criterion":"문장력","max":15,"description":"가독성"}]',
 '1) 품질 관리(저발현 유전자 제거, 배치효과 보정), 2) 정규화(TPM/FPKM, log2 변환), 3) 특성선택(분산 상위 유전자 추출).',
 300, 2000, 70),

(6, 1, '주요 바이오 DB 비교',
 'NCBI GenBank, UniProt, PDB 중 2개를 선택하여 각각 어떤 데이터를 제공하는지와 AI 연구에 어떻게 활용되는지 비교 설명하세요. (300자 이상)',
 '[{"criterion":"DB 설명","max":30,"description":"선택한 DB의 데이터 종류 정확"},{"criterion":"AI 활용","max":35,"description":"AI 연구 활용 사례 구체적"},{"criterion":"비교 관점","max":20,"description":"차이점과 상호보완 관계"},{"criterion":"문장력","max":15,"description":"가독성"}]',
 'GenBank: 염기 서열 DB → 서열 분류·변이 예측. UniProt: 단백질 정보 → 기능 예측 모델 입력. PDB: 3D 구조 → AlphaFold 학습 데이터.',
 300, 2000, 70),

(7, 1, 'AlphaFold의 혁신과 한계',
 'AlphaFold2의 핵심 혁신(아이디어·구조)을 간단히 요약하고, 여전히 남아있는 한계점을 최소 2가지 제시하세요. (300자 이상)',
 '[{"criterion":"혁신 요약","max":35,"description":"MSA·Evoformer·Structure Module 등 핵심"},{"criterion":"한계 제시","max":30,"description":"동적 구조·복합체·신종 단백질 등"},{"criterion":"통찰","max":20,"description":"실무 영향과 전망"},{"criterion":"문장력","max":15,"description":"가독성"}]',
 'MSA로 진화적 공진화 정보를 활용, Evoformer로 쌍단위 관계 학습, 구조모듈로 3D 좌표 예측. 한계: 동적 구조·리간드 결합·신종 단백질 예측 어려움.',
 300, 2000, 70),

(8, 1, '유전자 치료 파이프라인에서 AI의 역할',
 '유전자 치료제 개발 파이프라인(타깃 발굴 → 전달체 설계 → 전임상 → 임상)의 각 단계에서 AI가 기여할 수 있는 구체적 역할을 단계별로 서술하세요. (300자 이상)',
 '[{"criterion":"단계 커버리지","max":30,"description":"4단계 모두 언급"},{"criterion":"AI 역할 구체성","max":35,"description":"각 단계의 AI 기법과 산출물"},{"criterion":"현실성","max":20,"description":"실제 적용 사례 반영"},{"criterion":"문장력","max":15,"description":"가독성"}]',
 '타깃 발굴: 유전체 데이터 기반 후보 유전자 예측. 전달체 설계: AAV 캡시드 최적화에 딥러닝. 전임상: 독성/효능 예측 ML. 임상: 환자 층화·반응 예측.',
 300, 2000, 70);
