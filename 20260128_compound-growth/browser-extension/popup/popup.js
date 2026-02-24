// 설정
const API_URL = 'http://localhost:3000/api/clipper';

// DOM 요소
const form = document.getElementById('clipForm');
const titleInput = document.getElementById('title');
const contentInput = document.getElementById('content');
const domainSelect = document.getElementById('domain');
const saveBtn = document.getElementById('saveBtn');
const statusDiv = document.getElementById('status');
const openAppLink = document.getElementById('openApp');

// 현재 탭 정보 가져오기
async function getCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

// 선택된 텍스트 가져오기
async function getSelectedText() {
  const tab = await getCurrentTab();

  try {
    const [result] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => window.getSelection().toString()
    });
    return result?.result || '';
  } catch (e) {
    return '';
  }
}

// 페이지 로드 시 초기화
document.addEventListener('DOMContentLoaded', async () => {
  const tab = await getCurrentTab();

  // 페이지 제목으로 초기값 설정
  if (tab?.title) {
    titleInput.value = tab.title;
  }

  // 선택된 텍스트가 있으면 content에 설정
  const selectedText = await getSelectedText();
  if (selectedText) {
    contentInput.value = selectedText;
  }
});

// 폼 제출
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const tab = await getCurrentTab();
  const title = titleInput.value.trim();
  const content = contentInput.value.trim();
  const domain = domainSelect.value;

  if (!title) {
    showStatus('제목을 입력해주세요.', 'error');
    return;
  }

  saveBtn.disabled = true;
  saveBtn.textContent = '저장 중...';

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title,
        content,
        url: tab?.url,
        selectedText: content,
        domain: domain || null
      })
    });

    if (!response.ok) {
      throw new Error('저장 실패');
    }

    const data = await response.json();
    showStatus('저장되었습니다!', 'success');

    // 3초 후 팝업 닫기
    setTimeout(() => window.close(), 2000);
  } catch (error) {
    console.error('Save error:', error);
    showStatus('저장에 실패했습니다. 앱이 실행 중인지 확인하세요.', 'error');
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = '저장하기';
  }
});

// 앱 열기
openAppLink.addEventListener('click', (e) => {
  e.preventDefault();
  chrome.tabs.create({ url: 'http://localhost:3000' });
});

// 상태 표시
function showStatus(message, type) {
  statusDiv.textContent = message;
  statusDiv.className = `status ${type}`;
  statusDiv.style.display = 'block';

  if (type === 'success') {
    setTimeout(() => {
      statusDiv.style.display = 'none';
    }, 3000);
  }
}
