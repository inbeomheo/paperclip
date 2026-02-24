// 컨텍스트 메뉴 생성
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'saveToCompoundGrowth',
    title: '복리 성장에 저장',
    contexts: ['selection', 'page']
  });
});

// 컨텍스트 메뉴 클릭 핸들러
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'saveToCompoundGrowth') {
    const selectedText = info.selectionText || '';
    const pageTitle = tab.title || '';
    const pageUrl = tab.url || '';

    // 팝업 열기 (선택된 텍스트 정보와 함께)
    await chrome.storage.local.set({
      pendingClip: {
        title: pageTitle,
        content: selectedText,
        url: pageUrl
      }
    });

    // 팝업 열기
    chrome.action.openPopup();
  }
});

// 메시지 핸들러
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GET_PENDING_CLIP') {
    chrome.storage.local.get(['pendingClip'], (result) => {
      sendResponse(result.pendingClip || null);
      // 사용 후 삭제
      chrome.storage.local.remove('pendingClip');
    });
    return true; // 비동기 응답 사용
  }
});
