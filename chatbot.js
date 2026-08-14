// chatbot.js - Complete Working Version
window.chatBot = {
    approvedFAQs: [],
    
    init: function() {
        this.createUI();
        this.loadFAQs();
    },

    createUI: function() {
        // Add CSS styles
        const style = document.createElement('style');
        style.innerHTML = `
            .chatbot-toggle {
                position: fixed;
                bottom: 30px;
                right: 30px;
                width: 60px;
                height: 60px;
                background: linear-gradient(135deg, #fd79a8, #e84393);
                border-radius: 50%;
                border: none;
                color: white;
                font-size: 28px;
                cursor: pointer;
                z-index: 9999;
                box-shadow: 0 4px 15px rgba(232,67,147,0.4);
                transition: transform 0.3s;
            }
            .chatbot-toggle:hover {
                transform: scale(1.1);
            }
            .chatbot-container {
                display: none;
                position: fixed;
                bottom: 100px;
                right: 30px;
                width: 350px;
                height: 500px;
                background: white;
                border-radius: 15px;
                box-shadow: 0 5px 30px rgba(0,0,0,0.2);
                z-index: 9999;
                flex-direction: column;
                font-family: 'Poppins', sans-serif;
                overflow: hidden;
            }
            .chatbot-container.active {
                display: flex;
            }
            .chat-header {
                background: linear-gradient(135deg, #fd79a8, #e84393);
                color: white;
                padding: 15px;
                display: flex;
                justify-content: space-between;
                align-items: center;
            }
            .chat-messages {
                flex: 1;
                padding: 15px;
                overflow-y: auto;
                background: #f8f9fa;
            }
            .msg {
                margin-bottom: 10px;
                display: flex;
            }
            .msg.bot {
                justify-content: flex-start;
            }
            .msg.user {
                justify-content: flex-end;
            }
            .bubble {
                max-width: 80%;
                padding: 10px 15px;
                border-radius: 15px;
                font-size: 14px;
                line-height: 1.4;
            }
            .msg.bot .bubble {
                background: white;
                color: #333;
                border-bottom-left-radius: 5px;
            }
            .msg.user .bubble {
                background: #e84393;
                color: white;
                border-bottom-right-radius: 5px;
            }
            .chat-input {
                padding: 15px;
                border-top: 1px solid #eee;
                display: flex;
                gap: 10px;
                background: white;
            }
            .chat-input input {
                flex: 1;
                padding: 10px 15px;
                border: 1px solid #ddd;
                border-radius: 20px;
                outline: none;
            }
            .chat-input input:focus {
                border-color: #e84393;
            }
            .chat-input button {
                background: #e84393;
                color: white;
                border: none;
                width: 40px;
                height: 40px;
                border-radius: 50%;
                cursor: pointer;
                font-size: 18px;
            }
            .chat-input button:hover {
                background: #d63384;
            }
        `;
        document.head.appendChild(style);

        // Create the pink toggle button with chat bubble icon
        const toggleBtn = document.createElement('button');
        toggleBtn.className = 'chatbot-toggle';
        toggleBtn.innerHTML = '💬';
        toggleBtn.title = 'Open Chat';
        toggleBtn.onclick = function() {
            document.getElementById('chatbotContainer').classList.toggle('active');
        };

        // Create chat container
        const chatContainer = document.createElement('div');
        chatContainer.id = 'chatbotContainer';
        chatContainer.className = 'chatbot-container';
        chatContainer.innerHTML = `
            <div class="chat-header">
                <div>
                    <strong style="font-size: 16px;">ERS Assistant</strong><br>
                    <small style="font-size: 11px; opacity: 0.9;">Online | EN/TL</small>
                </div>
                <button onclick="document.getElementById('chatbotContainer').classList.remove('active')" 
                        style="background: none; border: none; color: white; font-size: 24px; cursor: pointer; line-height: 1;">
                    &times;
                </button>
            </div>
            <div class="chat-messages" id="chatMessages">
                <div class="msg bot">
                    <div class="bubble">
                        Hello! Welcome to ERS Maternity and Pediatric Care! How can I help you today?
                    </div>
                </div>
            </div>
            <div class="chat-input">
                <input type="text" id="chatInput" placeholder="Type your question..." 
                       onkeypress="if(event.key==='Enter') window.chatBot.send()">
                <button onclick="window.chatBot.send()">➤</button>
            </div>
        `;

        // Add both to page
        document.body.appendChild(toggleBtn);
        document.body.appendChild(chatContainer);
        
        console.log('✅ Chatbot UI created');
    },

    loadFAQs: async function() {
        if (!window.supabaseClient) {
            setTimeout(() => this.loadFAQs(), 1000);
            return;
        }
        const { data, error } = await window.supabaseClient
            .from('faq_improvements')
            .select('*')
            .eq('is_approved', true);
        
        if (error) {
            console.error('Error loading FAQs:', error);
        } else {
            this.approvedFAQs = data || [];
            console.log('✅ Loaded', this.approvedFAQs.length, 'FAQs');
        }
    },

    send: function() {
        const input = document.getElementById('chatInput');
        const text = input.value.trim();
        if (!text) return;

        this.addMessage(text, 'user');
        input.value = '';

        setTimeout(() => {
            const response = this.findBestAnswer(text);
            this.addMessage(response, 'bot');
            this.logToDB(text, response);
        }, 500);
    },

    addMessage: function(text, sender) {
        const messagesDiv = document.getElementById('chatMessages');
        const msgDiv = document.createElement('div');
        msgDiv.className = `msg ${sender}`;
        msgDiv.innerHTML = `<div class="bubble">${text}</div>`;
        messagesDiv.appendChild(msgDiv);
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
    },

    getBasicResponse: function(text) {
        const lower = text.toLowerCase();
        if (lower.includes('thank') || lower.includes('salamat') || lower.includes('thanks')) {
            return "You're very welcome! Is there anything else I can help you with today?";
        }
        if (lower.includes('hello') || lower.includes('hi') || lower.includes('good morning') || lower.includes('good afternoon') || lower.includes('kumusta')) {
            return "Hello! Welcome to ERS Maternity and Pediatric Care. How can I assist you today?";
        }
        if (lower.includes('bye') || lower.includes('goodbye') || lower.includes('salamat ulit')) {
            return "Thank you for contacting us. Have a wonderful day!";
        }
        return null;
    },

    getWebsiteInfo: function(text) {
        const lower = text.toLowerCase();
        
        if (lower.includes('book') || lower.includes('appointment') || lower.includes('schedule') || lower.includes('pa book')) {
            return "To book an appointment, click the 'Book Appointment' button at the top of our website, or call us at +63 970 471 6507.";
        }
        if (lower.includes('where') || lower.includes('location') || lower.includes('address') || lower.includes('saan')) {
            return "We are located at Trece Martires - Indang Road, Trece Martires City, Cavite 4109.";
        }
        if (lower.includes('hour') || lower.includes('time') || lower.includes('open') || lower.includes('oras')) {
            return "We are open Monday to Saturday from 8:00 AM to 5:00 PM. We are closed on Sundays.";
        }
        if (lower.includes('doctor') || lower.includes('sino') || lower.includes('dr.')) {
            return "Our attending physicians are Dr. Evalyn Rivera-Castillo and Dr. Elli Sinsay.";
        }
        return null;
    },

    findBestAnswer: function(question) {
        const lower = question.toLowerCase();
        
        const basicResponse = this.getBasicResponse(question);
        if (basicResponse) return basicResponse;

        const websiteInfo = this.getWebsiteInfo(question);
        if (websiteInfo) return websiteInfo;

        // Check for specific medical terms
        const qHasNSD = lower.includes('nsd');
        const qHasCS = lower.includes('cs') || lower.includes('c-section');
        const qHasCheckup = lower.includes('checkup') || lower.includes('check-up') || lower.includes('check up');

        let bestMatch = null;
        let bestScore = 0;

        for (let faq of this.approvedFAQs) {
            const faqLower = faq.question.toLowerCase();
            let score = 0;

            const fHasNSD = faqLower.includes('nsd');
            const fHasCS = faqLower.includes('cs') || faqLower.includes('c-section');
            const fHasCheckup = faqLower.includes('checkup') || faqLower.includes('check-up') || faqLower.includes('check up');

            // Huge penalty for medical term mismatch
            if (qHasNSD && !fHasNSD) score -= 10000;
            if (qHasCS && !fHasCS) score -= 10000;
            if (qHasCheckup && !fHasCheckup) score -= 10000;

            // Huge bonus for medical term match
            if (qHasNSD && fHasNSD) score += 10000;
            if (qHasCS && fHasCS) score += 10000;
            if (qHasCheckup && fHasCheckup) score += 10000;

            // Word matching
            const qWords = lower.split(/\s+/).filter(w => w.length > 2);
            const fWords = faqLower.split(/\s+/).filter(w => w.length > 2);
            
            for (let qw of qWords) {
                for (let fw of fWords) {
                    if (qw === fw) score += 20;
                    else if (qw.includes(fw) || fw.includes(qw)) score += 10;
                }
            }

            if (lower.includes(faqLower)) score += 500;
            if (faqLower.includes(lower)) score += 500;

            if (score > bestScore) {
                bestScore = score;
                bestMatch = faq;
            }
        }

        console.log('Best match:', bestMatch ? bestMatch.question : 'None', 'Score:', bestScore);

        if (bestMatch && bestScore > 0) {
            return bestMatch.approved_answer;
        }
        
        return "I'm not sure about that. Please call us at +63 970 471 6507 for more information.";
    },

    logToDB: async function(q, a) {
        if (!window.supabaseClient) return;
        await window.supabaseClient.from('ai_conversations').insert([{
            user_message: q,
            ai_response: a,
            source: 'chatbot'
        }]);
    }
};

// Initialize when page loads
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.chatBot.init());
} else {
    window.chatBot.init();
}
