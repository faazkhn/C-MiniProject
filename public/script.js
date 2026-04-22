const timeslots = ["9 AM", "10 AM", "11 AM", "12 PM", "1 PM", "2 PM", "3 PM", "4 PM", "5 PM"];
let currentUser = null;
let currentTab = 'schedule';
let myActiveBooking = null;

async function handleAuth(action) {
    const userStr = document.getElementById('username').value.trim();
    const passStr = document.getElementById('password').value;
    const errorEl = document.getElementById('authError');

    if (!userStr || !passStr) {
        errorEl.innerText = "Please enter both username and password.";
        errorEl.classList.remove('hidden');
        return;
    }

    try {
        const res = await fetch('/api/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: action, username: userStr, password: passStr })
        });
        const data = await res.json();

        if (data.status === 'success') {
            currentUser = userStr;
            document.getElementById('loginView').classList.add('hidden');
            document.getElementById('userInfo').classList.remove('hidden');
            document.getElementById('userInfo').classList.add('flex');
            document.getElementById('displayUser').innerText = currentUser;
            switchTab('schedule');
            loadSchedule();
        } else {
            errorEl.innerText = data.message;
            errorEl.classList.remove('hidden');
        }
    } catch (err) {
        errorEl.innerText = "Error connecting to server.";
        errorEl.classList.remove('hidden');
    }
}

function logout() {
    currentUser = null;
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
    document.getElementById('userInfo').classList.add('hidden');
    document.getElementById('userInfo').classList.remove('flex');
    document.getElementById('scheduleView').classList.add('hidden');
    document.getElementById('scheduleView').classList.remove('flex');
    document.getElementById('myBookingView').classList.add('hidden');
    document.getElementById('myBookingView').classList.remove('flex');
    document.getElementById('loginView').classList.remove('hidden');
}

function switchTab(tab) {
    currentTab = tab;

    const tabSched = document.getElementById('tabSchedule');
    const tabMy = document.getElementById('tabMyBooking');

    if (tab === 'schedule') {
        tabSched.classList.add('text-spark', 'border-spark');
        tabSched.classList.remove('text-muted', 'border-transparent');
        tabMy.classList.remove('text-spark', 'border-spark');
        tabMy.classList.add('text-muted', 'border-transparent');

        document.getElementById('scheduleView').classList.remove('hidden');
        document.getElementById('scheduleView').classList.add('flex');
        document.getElementById('myBookingView').classList.add('hidden');
        document.getElementById('myBookingView').classList.remove('flex');

        loadSchedule();
    } else {
        tabMy.classList.add('text-spark', 'border-spark');
        tabMy.classList.remove('text-muted', 'border-transparent');
        tabSched.classList.remove('text-spark', 'border-spark');
        tabSched.classList.add('text-muted', 'border-transparent');

        document.getElementById('myBookingView').classList.remove('hidden');
        document.getElementById('myBookingView').classList.add('flex');
        document.getElementById('scheduleView').classList.add('hidden');
        document.getElementById('scheduleView').classList.remove('flex');

        loadSchedule();
    }
}

async function loadSchedule() {
    if (!currentUser) return;
    try {
        const response = await fetch('/api/schedule');
        const data = await response.json();
        myActiveBooking = null;
        renderGrid(data.rooms);
        renderMyBookingPage();
    } catch (err) {
        console.error("Failed to load schedule", err);
    }
}

function renderGrid(rooms) {
    const grid = document.getElementById('grid');
    grid.innerHTML = '';

    const gridContainer = document.createElement('div');
    gridContainer.className = "grid gap-2";
    gridContainer.style.gridTemplateColumns = "80px repeat(9, 1fr)";
    grid.appendChild(gridContainer);

    gridContainer.appendChild(document.createElement('div'));

    timeslots.forEach(time => {
        const header = document.createElement('div');
        header.className = 'text-center text-sm font-medium text-muted py-2 border-b border-[#333]';
        header.innerText = time;
        gridContainer.appendChild(header);
    });

    rooms.forEach((slots, roomIndex) => {
        const label = document.createElement('div');
        label.className = 'flex items-center justify-start text-sm font-medium text-offwhite border-r border-[#333] pr-2';
        label.innerText = `Room ${roomIndex + 1}`;
        gridContainer.appendChild(label);

        slots.forEach((slot, slotIndex) => {
            const cell = document.createElement('div');
            cell.className = 'h-12 relative flex justify-center items-center text-xs font-medium transition-colors';

            if (slot.locked) {
                cell.classList.add('bg-[#111]', 'text-[#555]', 'cursor-not-allowed');
                cell.innerText = slot.booked ? 'Ended' : 'Passed';
            }
            else if (slot.booked) {
                if (slot.name === currentUser) {
                    cell.classList.add('bg-spark/10', 'border', 'border-spark', 'text-spark', 'cursor-pointer', 'hover:bg-spark', 'hover:text-void');
                    cell.innerText = 'Your Booking';
                    cell.onclick = () => openModal(roomIndex, slotIndex, 'cancel');
                    if (!myActiveBooking) myActiveBooking = { room: roomIndex + 1, time: timeslots[slotIndex], slotIndex: slotIndex };
                } else {
                    cell.classList.add('bg-[#222]', 'text-muted', 'cursor-not-allowed');
                    cell.innerText = 'Booked';
                    cell.title = `Booked by: ${slot.name}`;
                }
            }
            else {
                cell.classList.add('bg-surface', 'border', 'border-[#333]', 'text-offwhite', 'cursor-pointer', 'hover:border-spark', 'hover:text-spark');
                cell.innerText = 'Available';
                cell.onclick = () => openModal(roomIndex, slotIndex, 'book');
            }
            gridContainer.appendChild(cell);
        });
    });
}

function renderMyBookingPage() {
    const container = document.getElementById('myBookingContent');
    container.innerHTML = '';

    if (myActiveBooking) {
        const h2 = document.createElement('h2');
        h2.className = 'text-2xl font-display font-bold text-offwhite mb-2';
        h2.innerText = 'Your Current Booking';

        const p1 = document.createElement('p');
        p1.className = 'text-muted mb-8';
        p1.innerText = 'You have 1 active upcoming reservation.';

        const card = document.createElement('div');
        card.className = 'bg-void border border-spark p-6 inline-block w-full max-w-sm text-left mx-auto relative';

        const cornerTL = document.createElement('div');
        cornerTL.className = 'absolute -top-1 -left-1 w-3 h-3 border-t border-l border-spark';
        const cornerBR = document.createElement('div');
        cornerBR.className = 'absolute -bottom-1 -right-1 w-3 h-3 border-b border-r border-spark';

        const roomDiv = document.createElement('div');
        roomDiv.className = 'text-muted text-sm mb-1';
        roomDiv.innerText = 'Room';

        const roomVal = document.createElement('div');
        roomVal.className = 'text-xl font-bold text-offwhite mb-4';
        roomVal.innerText = `Room ${myActiveBooking.room}`;

        const timeDiv = document.createElement('div');
        timeDiv.className = 'text-muted text-sm mb-1';
        timeDiv.innerText = 'Time';

        const timeVal = document.createElement('div');
        timeVal.className = 'text-xl font-bold text-spark mb-8';
        timeVal.innerText = myActiveBooking.time;

        const btn = document.createElement('button');
        btn.className = 'w-full bg-red-500 hover:bg-red-600 text-white font-bold py-3 transition-colors';
        btn.innerText = 'Cancel Booking';
        btn.onclick = () => openModal(myActiveBooking.room - 1, myActiveBooking.slotIndex, 'cancel');

        card.appendChild(cornerTL);
        card.appendChild(cornerBR);
        card.appendChild(roomDiv);
        card.appendChild(roomVal);
        card.appendChild(timeDiv);
        card.appendChild(timeVal);
        card.appendChild(btn);

        container.appendChild(h2);
        container.appendChild(p1);
        container.appendChild(card);
    } else {
        const icon = document.createElement('div');
        icon.className = 'text-4xl mb-4 opacity-50';
        icon.innerText = '📅';

        const h2 = document.createElement('h2');
        h2.className = 'text-xl font-display font-bold text-offwhite mb-2';
        h2.innerText = 'No Active Bookings';

        const p1 = document.createElement('p');
        p1.className = 'text-muted mb-6';
        p1.innerText = 'You currently do not have any upcoming reservations.';

        const btn = document.createElement('button');
        btn.className = 'bg-spark hover:bg-ember text-void font-bold px-6 py-2.5 transition-colors';
        btn.innerText = 'Browse Schedule';
        btn.onclick = () => switchTab('schedule');

        container.appendChild(icon);
        container.appendChild(h2);
        container.appendChild(p1);
        container.appendChild(btn);
    }
}

function openModal(room, slot, actionType) {
    document.getElementById('modalRoom').value = room;
    document.getElementById('modalSlot').value = slot;
    document.getElementById('modalError').classList.add('hidden');

    const title = document.getElementById('modalTitle');
    const desc = document.getElementById('modalDesc');
    const btn = document.getElementById('modalConfirmBtn');

    if (actionType === 'book') {
        title.innerText = "Confirm Booking";
        desc.innerText = `Are you sure you want to book Room ${room + 1} at ${timeslots[slot]}?`;
        btn.innerText = "Book Room";
        btn.className = "flex-1 bg-spark hover:bg-ember text-void font-bold py-2.5 transition-colors";
        btn.onclick = () => submitAction('/api/book');
    } else {
        title.innerText = "Cancel Booking";
        desc.innerText = `Are you sure you want to cancel your reservation for Room ${room + 1} at ${timeslots[slot]}?`;
        btn.innerText = "Yes, Cancel";
        btn.className = "flex-1 border border-[#333] hover:bg-red-500 text-red-500 hover:text-white font-bold py-2.5 transition-colors";
        btn.onclick = () => submitAction('/api/cancel');
    }

    document.getElementById('actionModal').classList.remove('hidden');
}

function closeModal() {
    document.getElementById('actionModal').classList.add('hidden');
}

async function submitAction(endpoint) {
    const room = document.getElementById('modalRoom').value;
    const slot = document.getElementById('modalSlot').value;
    const errorEl = document.getElementById('modalError');

    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ room: parseInt(room), slot: parseInt(slot), username: currentUser })
        });

        const result = await response.json();

        if (result.status === 'success') {
            closeModal();
            loadSchedule();
        } else {
            errorEl.innerText = result.message;
            errorEl.classList.remove('hidden');
        }
    } catch (err) {
        errorEl.innerText = "Action failed. Please try again.";
        errorEl.classList.remove('hidden');
    }
}