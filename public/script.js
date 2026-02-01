document.addEventListener('DOMContentLoaded', () => {
    const themeToggle = document.getElementById('theme-toggle');
    const body = document.body;

    // Function to apply the saved theme on page load
    const applySavedTheme = () => {
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'dark') {
            body.classList.add('dark-mode');
        } else {
            body.classList.remove('dark-mode');
        }
    };

    // Event listener for the theme toggle button
    themeToggle.addEventListener('click', () => {
        body.classList.toggle('dark-mode');
        // Save the user's preference to localStorage
        if (body.classList.contains('dark-mode')) {
            localStorage.setItem('theme', 'dark');
        } else {
            localStorage.setItem('theme', 'light');
        }
    });

    // Apply the theme when the page loads
    applySavedTheme();

    const chatForm = document.getElementById('chat-form');
    const userInput = document.getElementById('user-input');
    const chatBox = document.getElementById('chat-box');

    // To maintain the conversation history
    let conversation = [];

    /**
     * Formats plain text with simple Markdown-like syntax into HTML.
     * @param {string} text - The plain text to format.
     * @returns {string} The formatted HTML string.
     */
    function formatTextToHtml(text) {
        // Basic security: escape a few characters to prevent simple XSS.
        // NOTE: For a production environment, a more robust sanitizer library like DOMPurify is recommended.
        let safeText = text.replace(/</g, "&lt;").replace(/>/g, "&gt;");

        // Apply formatting
        let formattedText = safeText
            // Bold (**text**)
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            // Headings (e.g., ### Title)
            .replace(/^### (.*$)/gim, '<h3>$1</h3>')
            // Horizontal rule (---)
            .replace(/^---$/gm, '<hr>')
            // Newlines to <br> for preserving line breaks
            .replace(/\n/g, '<br>');
        
        return formattedText;
    }

    /**
     * Adds a message to the chat box UI.
     * @param {string} sender - 'user' or 'bot'.
     * @param {string} text - The message text.
     * @returns {HTMLElement} The created message element.
     */
    function addMessageToUI(sender, text) {
        const messageElement = document.createElement('div');
        messageElement.className = `message ${sender}-message`;
        
        // Use innerHTML for bot messages to render formatting.
        // Use innerText for user messages to prevent any script injection from user input.
        if (sender === 'bot') {
            messageElement.innerHTML = formatTextToHtml(text);
        } else {
            messageElement.innerText = text;
        }

        chatBox.appendChild(messageElement);
        // Scroll to the latest message
        chatBox.scrollTop = chatBox.scrollHeight;
        return messageElement;
    }

    chatForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const userMessage = userInput.value.trim();

        if (!userMessage) {
            return;
        }

        // Add user message to the UI
        addMessageToUI('user', userMessage);
        // Add user message to the conversation history
        conversation.push({ role: 'user', text: userMessage });
        
        userInput.value = '';

        // Add a temporary "Thinking..." message from the bot
        const thinkingMessageElement = addMessageToUI('bot', 'Thinking<<.');

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ conversation }),
            });

            if (!response.ok) {
                throw new Error('Server responded with an error.');
            }

            const data = await response.json();

            if (data && data.result) {
                // Replace "Thinking..." with the actual AI response, now using innerHTML to render formatting
                thinkingMessageElement.innerHTML = formatTextToHtml(data.result);
                // Add AI response to the conversation history
                conversation.push({ role: 'model', text: data.result });
            } else {
                // If there's no result in the response
                thinkingMessageElement.innerText = 'Sorry, no response received.';
            }
        } catch (error) {
            console.error('Failed to get response:', error);
            // If the fetch itself fails
            thinkingMessageElement.innerText = 'Failed to get response from server.';
        }
    });
});
