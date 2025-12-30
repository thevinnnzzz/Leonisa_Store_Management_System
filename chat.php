<?php
include 'includes/header.php';
?>

<div class="h-[calc(100vh-140px)] flex bg-card-light dark:bg-card-dark rounded-[2.5rem] shadow-sm border border-border-light dark:border-border-dark overflow-hidden animate-in fade-in duration-500">
    <!-- Left Pane: User List -->
    <div class="w-80 border-r border-border-light dark:border-border-dark flex flex-col bg-gray-50/30 dark:bg-gray-800/10">
        <div class="p-6 border-b border-border-light dark:border-border-dark">
            <h2 class="text-xl font-black text-text-light dark:text-text-dark tracking-tight mb-4">Messages</h2>
            <div class="relative group">
                <i data-lucide="search" class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-primary transition-colors z-10"></i>
                <input type="text" id="user-search" placeholder="Search contacts..." 
                    class="w-full pl-11 pr-4 py-2.5 bg-white dark:bg-gray-900 border border-border-light dark:border-gray-700 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none shadow-sm">
            </div>
        </div>
        <div id="contacts-list" class="flex-1 overflow-y-auto p-4 space-y-2">
            <!-- Contacts will be loaded here via AJAX -->
            <div class="flex items-center justify-center h-20 text-gray-400 italic text-sm">Loading contacts...</div>
        </div>
    </div>

    <!-- Right Pane: Chat Window -->
    <div id="chat-window" class="flex-1 flex flex-col bg-white dark:bg-gray-950 px-0">
        <!-- Initial State: No Conversation Selected -->
        <div id="no-chat" class="flex-1 flex flex-col items-center justify-center text-center p-12 space-y-4">
            <div class="w-20 h-20 bg-indigo-50 dark:bg-indigo-900/20 rounded-3xl flex items-center justify-center text-primary dark:text-indigo-400">
                <i data-lucide="message-square" class="w-10 h-10"></i>
            </div>
            <div>
                <h3 class="text-lg font-black text-text-light dark:text-text-dark">Select a Conversation</h3>
                <p class="text-sm text-gray-500 dark:text-gray-400">Choose a team member from the list to start chatting.</p>
            </div>
        </div>

        <!-- Chat Header -->
        <div id="chat-header" class="hidden p-6 border-b border-border-light dark:border-border-dark flex items-center justify-between">
            <div class="flex items-center gap-4">
                <div id="header-avatar" class="w-12 h-12 bg-primary rounded-2xl flex items-center justify-center text-white font-black">
                    <!-- Initial -->
                </div>
                <div>
                    <h3 id="header-name" class="font-black text-text-light dark:text-text-dark leading-tight">Name</h3>
                    <p id="header-status" class="text-[0.65rem] font-bold text-primary uppercase tracking-widest">Role</p>
                </div>
            </div>
        </div>

        <!-- Messages Area -->
        <div id="messages-container" class="hidden flex-1 overflow-y-auto p-8 space-y-6">
            <!-- Messages will be loaded here -->
        </div>

        <!-- Input Area -->
        <div id="input-area" class="hidden p-6 border-t border-border-light dark:border-border-dark bg-gray-50/30 dark:bg-gray-800/10">
            <form id="message-form" class="flex items-center gap-2 lg:gap-4">
                <input type="file" id="chat-file-input" class="hidden" accept=".pdf,.xlsx,.xls">
                <button type="button" id="plus-btn" class="p-2 lg:p-3 text-gray-400 hover:text-primary transition-colors shrink-0 active:scale-95" onclick="document.getElementById('chat-file-input').click()">
                    <i data-lucide="plus-circle" class="w-6 h-6"></i>
                </button>
                <div class="flex-1 relative flex items-center">
                    <input type="text" id="message-input" placeholder="Type your message..." autocomplete="off"
                        class="w-full pl-6 pr-16 py-4 bg-white dark:bg-gray-900 border border-border-light dark:border-gray-700 rounded-2xl text-sm focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all outline-none shadow-sm">
                    <button type="submit" class="absolute right-2 p-2.5 bg-primary text-white rounded-xl hover:bg-primary-hover shadow-lg shadow-primary/20 transition-all active:scale-95 group flex items-center justify-center">
                        <i data-lucide="send" class="w-5 h-5 transition-transform group-hover:translate-x-0.5"></i>
                    </button>
                </div>
            </form>
        </div>
    </div>
</div>

<script>
let currentContactId = null;
let lastMessageId = 0;
let pollingInterval = null;
const currentUserId = <?php echo $_SESSION['user_id']; ?>;

function loadContacts() {
    fetch('ajax/chat_handler.php?action=fetch_contacts')
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                const list = document.getElementById('contacts-list');
                list.innerHTML = data.contacts.map(c => `
                    <div onclick="selectContact(${c.id}, '${escapeHtml(c.username)}', '${c.role}')" 
                        class="flex items-center gap-4 p-4 rounded-2xl cursor-pointer transition-all ${currentContactId == c.id ? 'bg-indigo-50 dark:bg-primary/10 ring-1 ring-primary/20' : 'hover:bg-gray-100 dark:hover:bg-gray-800/50'}">
                        <div class="relative">
                            <div class="w-12 h-12 bg-white dark:bg-gray-700 rounded-xl flex items-center justify-center text-primary font-black shadow-sm border border-gray-100 dark:border-gray-600">
                                ${c.username.charAt(0).toUpperCase()}
                            </div>
                            ${c.unread_count > 0 ? `<div class="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-white dark:border-gray-950">${c.unread_count}</div>` : ''}
                        </div>
                        <div class="flex-1 min-w-0">
                            <div class="flex justify-between items-start mb-0.5">
                                <h4 class="font-bold text-sm text-text-light dark:text-text-dark truncate">${c.username}</h4>
                                <span class="text-[10px] text-gray-400 font-medium">${formatTime(c.last_message_time)}</span>
                            </div>
                            <p class="text-xs text-gray-500 dark:text-gray-400 truncate">${c.last_message || 'Start a conversation'}</p>
                        </div>
                    </div>
                `).join('');
                lucide.createIcons();
            }
        });
}

function selectContact(id, name, role) {
    currentContactId = id;
    lastMessageId = 0;
    
    // UI Updates
    document.getElementById('no-chat').classList.add('hidden');
    document.getElementById('chat-header').classList.remove('hidden');
    document.getElementById('messages-container').classList.remove('hidden');
    document.getElementById('input-area').classList.remove('hidden');
    
    document.getElementById('header-name').textContent = name;
    document.getElementById('header-status').textContent = role;
    document.getElementById('header-avatar').textContent = name.charAt(0).toUpperCase();
    
    document.getElementById('messages-container').innerHTML = '';
    
    loadMessages();
    loadContacts(); // Refresh unread count
    
    if (pollingInterval) clearInterval(pollingInterval);
    pollingInterval = setInterval(loadMessages, 3000);
}

function loadMessages() {
    if (!currentContactId) return;
    
    fetch(`ajax/chat_handler.php?action=fetch_messages&contact_id=${currentContactId}&last_id=${lastMessageId}`)
        .then(res => res.json())
        .then(data => {
            if (data.success && data.messages.length > 0) {
                const container = document.getElementById('messages-container');
                data.messages.forEach(m => {
                    const isMe = m.sender_id == currentUserId;
                    const div = document.createElement('div');
                    div.className = `flex ${isMe ? 'justify-end' : 'justify-start'}`;
                    div.innerHTML = `
                        <div class="max-w-[70%] group">
                            <div class="p-4 rounded-2xl text-sm font-medium shadow-sm transition-all ${isMe ? 'bg-primary text-white rounded-tr-none' : 'bg-gray-100 dark:bg-gray-800 text-text-light dark:text-text-dark rounded-tl-none'}">
                                ${m.message ? `<div class="mb-1">${escapeHtml(m.message)}</div>` : ''}
                                ${m.file_path ? `
                                    <a href="${m.file_path}" target="_blank" class="flex items-center gap-3 p-3 bg-white/10 dark:bg-black/10 rounded-xl hover:bg-white/20 dark:hover:bg-black/20 transition-all border border-white/20 mt-1">
                                        <div class="p-2 bg-white/20 rounded-lg">
                                            <i data-lucide="${m.file_name.endsWith('.pdf') ? 'file-text' : 'file-spreadsheet'}" class="w-5 h-5"></i>
                                        </div>
                                        <div class="flex-1 min-w-0">
                                            <div class="text-xs font-black truncate">${escapeHtml(m.file_name)}</div>
                                            <div class="text-[0.6rem] font-bold opacity-70 uppercase">Click to download</div>
                                        </div>
                                        <i data-lucide="download" class="w-4 h-4 opacity-70"></i>
                                    </a>
                                ` : ''}
                            </div>
                            <div class="mt-1.5 flex items-center gap-2 ${isMe ? 'justify-end' : 'justify-start'} opacity-0 group-hover:opacity-100 transition-opacity">
                                <span class="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">${formatDateTime(m.created_at)}</span>
                                ${isMe ? `<i data-lucide="${m.is_read ? 'check-check' : 'check'}" class="w-3 h-3 text-indigo-300"></i>` : ''}
                            </div>
                        </div>
                    `;
                    container.appendChild(div);
                    lastMessageId = m.id;
                });
                
                container.scrollTop = container.scrollHeight;
                lucide.createIcons();
            }
        });
}

document.getElementById('message-form').onsubmit = function(e) {
    e.preventDefault();
    const input = document.getElementById('message-input');
    const fileInput = document.getElementById('chat-file-input');
    const msg = input.value.trim();
    const file = fileInput.files[0];
    
    if (!msg && !file) return;
    if (!currentContactId) return;
    
    const formData = new FormData();
    formData.append('action', 'send_message');
    formData.append('receiver_id', currentContactId);
    if (msg) formData.append('message', msg);
    if (file) formData.append('file', file);
    
    // UI Reset
    input.value = '';
    fileInput.value = '';
    const plusBtn = document.getElementById('plus-btn');
    plusBtn.classList.remove('text-primary');
    plusBtn.classList.add('text-gray-400');

    fetch('ajax/chat_handler.php', { method: 'POST', body: formData })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                loadMessages();
                loadContacts();
            } else {
                alert(data.error || 'Failed to send message');
            }
        });
};

document.getElementById('chat-file-input').onchange = function() {
    const file = this.files[0];
    if (file) {
        const plusBtn = document.getElementById('plus-btn');
        const ext = file.name.split('.').pop().toLowerCase();
        const allowed = ['pdf', 'xlsx', 'xls'];
        
        if (!allowed.includes(ext)) {
            alert('Allowed formats: PDF, Excel only.');
            this.value = '';
            plusBtn.classList.remove('text-primary');
            plusBtn.classList.add('text-gray-400');
            return;
        }
        
        if (file.size > 10 * 1024 * 1024) {
            alert('File size must be less than 10MB.');
            this.value = '';
            plusBtn.classList.remove('text-primary');
            plusBtn.classList.add('text-gray-400');
            return;
        }
        
        plusBtn.classList.remove('text-gray-400');
        plusBtn.classList.add('text-primary');
    }
};

function formatTime(timestamp) {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDateTime(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Search filtering logic
document.getElementById('user-search').oninput = function() {
    const term = this.value.toLowerCase();
    const contacts = document.querySelectorAll('#contacts-list > div');
    contacts.forEach(c => {
        const name = c.querySelector('h4').textContent.toLowerCase();
        c.style.display = name.includes(term) ? 'flex' : 'none';
    });
};

// Initial Load
loadContacts();
setInterval(loadContacts, 10000); // Polling contacts list occasionally
</script>

<?php include 'includes/footer.php'; ?>
