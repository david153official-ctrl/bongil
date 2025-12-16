// DOM 요소
const scriptInput = document.getElementById('scriptInput');
const analyzeBtn = document.getElementById('analyzeBtn');
const clearBtn = document.getElementById('clearBtn');
const loadingIndicator = document.getElementById('loadingIndicator');
const scenesContainer = document.getElementById('scenesContainer');

// 이벤트 리스너
analyzeBtn.addEventListener('click', analyzeScript);
clearBtn.addEventListener('click', clearAll);

// 대본 분석 및 이미지 생성
async function analyzeScript() {
    const scriptText = scriptInput.value.trim();
    
    if (!scriptText) {
        alert('대본을 입력해주세요!');
        return;
    }
    
    // 로딩 표시
    loadingIndicator.classList.remove('hidden');
    scenesContainer.innerHTML = '';
    analyzeBtn.disabled = true;
    
    try {
        // 대본을 장면별로 분석
        const scenes = parseScript(scriptText);
        
        if (scenes.length === 0) {
            throw new Error('유효한 장면을 찾을 수 없습니다.');
        }
        
        // 각 장면에 대해 이미지 생성
        for (let i = 0; i < scenes.length; i++) {
            await generateSceneCard(scenes[i], i + 1);
            // 각 이미지 생성 사이에 약간의 딜레이
            await sleep(500);
        }
        
    } catch (error) {
        showError(error.message);
    } finally {
        loadingIndicator.classList.add('hidden');
        analyzeBtn.disabled = false;
    }
}

// 대본 파싱 (장면별로 분리)
function parseScript(scriptText) {
    const scenes = [];
    
    // 줄바꿈으로 분리
    const lines = scriptText.split('\n').filter(line => line.trim());
    
    // 패턴 1: "장면 N:" 형식
    const scenePattern1 = /^장면\s*(\d+)\s*[:：]\s*(.+)/i;
    
    // 패턴 2: "Scene N:" 형식
    const scenePattern2 = /^scene\s*(\d+)\s*[:：]\s*(.+)/i;
    
    // 패턴 3: 번호. 형식
    const scenePattern3 = /^(\d+)\.\s*(.+)/;
    
    let currentScene = null;
    
    lines.forEach(line => {
        let match;
        
        if ((match = line.match(scenePattern1)) || 
            (match = line.match(scenePattern2)) || 
            (match = line.match(scenePattern3))) {
            
            // 이전 장면 저장
            if (currentScene) {
                scenes.push(currentScene);
            }
            
            // 새 장면 시작
            currentScene = {
                number: match[1],
                description: match[2].trim()
            };
        } else if (currentScene && line.trim()) {
            // 현재 장면에 설명 추가
            currentScene.description += ' ' + line.trim();
        } else if (!currentScene && line.trim()) {
            // 번호 없이 시작하는 경우, 각 줄을 별도 장면으로
            scenes.push({
                number: scenes.length + 1,
                description: line.trim()
            });
        }
    });
    
    // 마지막 장면 저장
    if (currentScene) {
        scenes.push(currentScene);
    }
    
    // 장면이 없으면 전체를 하나의 장면으로
    if (scenes.length === 0 && scriptText.trim()) {
        scenes.push({
            number: 1,
            description: scriptText.trim()
        });
    }
    
    return scenes;
}

// 장면 카드 생성 및 이미지 생성
async function generateSceneCard(scene, index) {
    // 카드 생성
    const card = document.createElement('div');
    card.className = 'scene-card';
    
    const header = document.createElement('div');
    header.className = 'scene-header';
    header.textContent = `장면 ${index}`;
    
    const description = document.createElement('div');
    description.className = 'scene-description';
    description.textContent = scene.description;
    
    const imageContainer = document.createElement('div');
    imageContainer.className = 'scene-image';
    
    // 임시 플레이스홀더
    const placeholder = document.createElement('div');
    placeholder.className = 'placeholder';
    placeholder.textContent = '이미지 생성 중...';
    imageContainer.appendChild(placeholder);
    
    card.appendChild(header);
    card.appendChild(description);
    card.appendChild(imageContainer);
    scenesContainer.appendChild(card);
    
    // 이미지 생성
    try {
        const imageUrl = await generateImage(scene.description);
        
        // 플레이스홀더 제거 및 이미지 추가
        imageContainer.innerHTML = '';
        const img = document.createElement('img');
        img.src = imageUrl;
        img.alt = scene.description;
        imageContainer.appendChild(img);
        
    } catch (error) {
        placeholder.textContent = '이미지 생성 실패';
        placeholder.style.color = '#c33';
    }
}

// 이미지 생성 (여기서는 Unsplash API 사용 - 무료)
async function generateImage(description) {
    // 설명에서 키워드 추출
    const keywords = extractKeywords(description);
    
    // Unsplash API를 사용한 이미지 검색
    // 실제 AI 이미지 생성을 원하면 OpenAI DALL-E, Stability AI 등을 사용
    const query = keywords.join(' ');
    const unsplashUrl = `https://source.unsplash.com/800x600/?${encodeURIComponent(query)}`;
    
    // 이미지 로드 확인
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(unsplashUrl);
        img.onerror = () => reject(new Error('이미지 로드 실패'));
        img.src = unsplashUrl;
    });
}

// 키워드 추출 (간단한 버전)
function extractKeywords(text) {
    // 불용어 제거 및 의미있는 단어 추출
    const stopWords = ['이', '가', '을', '를', '은', '는', '에', '의', '와', '과', '도', '로', '으로', '에서', '한다', '있다', '되다'];
    
    const words = text
        .replace(/[^\w\s가-힣]/g, ' ')
        .split(/\s+/)
        .filter(word => word.length > 1 && !stopWords.includes(word))
        .slice(0, 5); // 상위 5개 키워드
    
    return words.length > 0 ? words : ['landscape', 'scene'];
}

// 초기화
function clearAll() {
    scriptInput.value = '';
    scenesContainer.innerHTML = '';
    loadingIndicator.classList.add('hidden');
}

// 오류 표시
function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.textContent = `오류: ${message}`;
    scenesContainer.innerHTML = '';
    scenesContainer.appendChild(errorDiv);
}

// 유틸리티: 딜레이
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
