const chatBox = document.getElementById('chat-box');
const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');

let conversation = [];

function appendMessage(role, text) {
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message', role);
    
    const bubble = document.createElement('div');
    bubble.classList.add('bubble');
    bubble.innerText = text;
    
    messageDiv.appendChild(bubble);
    chatBox.appendChild(messageDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
}

function showTypingIndicator() {
    const typingDiv = document.createElement('div');
    typingDiv.classList.add('message', 'bot', 'typing-indicator');
    typingDiv.innerHTML = `
        <div class="bubble typing">
            <span></span>
            <span></span>
            <span></span>
        </div>
    `;
    chatBox.appendChild(typingDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
    return typingDiv;
}

chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const text = userInput.value.trim();
    if (!text) return;
    
    // Add user message to UI
    appendMessage('user', text);
    userInput.value = '';
    
    // Add to conversation history
    conversation.push({ role: 'user', text });
    
    // Show typing indicator
    const typingIndicator = showTypingIndicator();
    
    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ conversation })
        });
        
        const data = await response.json();
        
        // Remove typing indicator
        chatBox.removeChild(typingIndicator);
        
        if (data.result) {
            appendMessage('bot', data.result);
            conversation.push({ role: 'bot', text: data.result });
        } else {
            appendMessage('bot', 'Maaf, terjadi kesalahan: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        chatBox.removeChild(typingIndicator);
        appendMessage('bot', 'Maaf, gagal menghubungi server.');
        console.error('Error:', error);
    }
});
