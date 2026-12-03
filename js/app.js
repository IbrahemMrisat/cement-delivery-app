// Cement Delivery Manager - application logic
// INITIALIZE FIREBASE (config is generated at build time, see scripts/generate-config.js)
firebase.initializeApp(window.FIREBASE_CONFIG);
var db = firebase.firestore();
var storage = firebase.storage();

// GLOBAL DATA ARRAYS
var drivers = [];
var companies = [];
var origins = [];
var clients = [];
var deliveries = [];

// EDITING STATES
var editingDriverId = null;
var editingCompanyId = null;
var editingOriginId = null;
var editingClientId = null;
var completingDeliveryId = null;

// UTILITY FUNCTIONS
function showNotification(message, type) {
    if (!type) type = 'success';
    var n = document.createElement('div');
    n.className = 'notification notification-' + type;
    n.textContent = message;
    document.getElementById('notificationContainer').appendChild(n);
    setTimeout(function() { n.remove(); }, 3000);
}

function openModal(id) {
    document.getElementById(id).classList.add('active');
}

function closeModal(id) {
    document.getElementById(id).classList.remove('active');
}

function formatCarNumber(num) {
    var d = (num || '').replace(/\D/g, '');
    return d.slice(0, 3) + '-' + d.slice(3, 5) + '-' + d.slice(5, 8);
}

function parseCarNumber(formatted) {
    return formatted.replace(/\D/g, '').slice(0, 8);
}

// DRIVERS
function loadDrivers() {
    db.collection('drivers').get().then(function(snap) {
        drivers = [];
        snap.forEach(function(doc) {
            drivers.push(Object.assign({ id: doc.id }, doc.data()));
        });
        renderDriversTable();
        updateDriverDropdowns();
    }).catch(function(e) {
        showNotification('שגיאה בטעינת נהגים', 'error');
    });
}

function renderDriversTable() {
    var tbody = document.getElementById('driversTableBody');
    tbody.innerHTML = drivers.map(function(d) {
        return '<tr><td>' + d.name + '</td><td>' + d.phone + '</td><td>' + formatCarNumber(d.carNumber) + '</td><td><div class="action-btns"><button class="action-btn edit-btn" onclick="editDriver(\'' + d.id + '\')">✏️</button><button class="action-btn delete-btn" onclick="deleteDriver(\'' + d.id + '\')">🗑️</button></div></td></tr>';
    }).join('');
}

function updateDriverDropdowns() {
    var select = document.getElementById('deliveryDriver');
    select.innerHTML = '<option value="">בחר נהג</option>' + drivers.map(function(d) {
        return '<option value="' + d.id + '">' + d.name + ' - ' + d.phone + '</option>';
    }).join('');
}

function openDriverModal() {
    editingDriverId = null;
    document.getElementById('driverName').value = '';
    document.getElementById('driverPhone').value = '';
    document.getElementById('driverCar').value = '';
    openModal('driverModal');
}

function editDriver(id) {
    var d = drivers.find(function(x) { return x.id === id; });
    if (d) {
        editingDriverId = id;
        document.getElementById('driverName').value = d.name;
        document.getElementById('driverPhone').value = d.phone;
        document.getElementById('driverCar').value = d.carNumber;
        openModal('driverModal');
    }
}

function saveDriver() {
    var name = document.getElementById('driverName').value.trim();
    var phone = document.getElementById('driverPhone').value.trim();
    var carNumber = parseCarNumber(document.getElementById('driverCar').value);
    
    if (!name || !phone || carNumber.length !== 8) {
        showNotification('אנא מלא את כל השדות בנכון', 'error');
        return;
    }

    if (editingDriverId) {
        db.collection('drivers').doc(editingDriverId).update({ name: name, phone: phone, carNumber: carNumber }).then(function() {
            showNotification('✅ נהג עודכן', 'success');
            closeModal('driverModal');
            loadDrivers();
        }).catch(function(e) {
            showNotification('שגיאה: ' + e.message, 'error');
        });
    } else {
        db.collection('drivers').add({ name: name, phone: phone, carNumber: carNumber }).then(function() {
            showNotification('✅ נהג נוסף', 'success');
            closeModal('driverModal');
            loadDrivers();
        }).catch(function(e) {
            showNotification('שגיאה: ' + e.message, 'error');
        });
    }
}

function deleteDriver(id) {
    if (!confirm('בטוח שברצונך למחוק?')) return;
    db.collection('drivers').doc(id).delete().then(function() {
        showNotification('✅ נהג נמחק', 'success');
        loadDrivers();
    }).catch(function(e) {
        showNotification('שגיאה', 'error');
    });
}

// CEMENT COMPANIES
function loadCementCompanies() {
    db.collection('cementCompanies').get().then(function(snap) {
        companies = [];
        snap.forEach(function(doc) {
            companies.push(Object.assign({ id: doc.id }, doc.data()));
        });
        renderCompaniesTable();
        updateCompanyDropdowns();
    }).catch(function(e) {
        showNotification('שגיאה בטעינת חברות', 'error');
    });
}

function renderCompaniesTable() {
    var tbody = document.getElementById('companiesTableBody');
    tbody.innerHTML = companies.map(function(c) {
        return '<tr><td>' + c.name + '</td><td>' + (c.reviewer || '-') + '</td><td>' + (c.phone || '-') + '</td><td><div class="action-btns"><button class="action-btn edit-btn" onclick="editCompany(\'' + c.id + '\')">✏️</button><button class="action-btn delete-btn" onclick="deleteCompany(\'' + c.id + '\')">🗑️</button></div></td></tr>';
    }).join('');
}

function updateCompanyDropdowns() {
    var html = '<option value="">בחר חברה</option>' + companies.map(function(c) {
        return '<option value="' + c.id + '">' + c.name + '</option>';
    }).join('');
    document.getElementById('originCompany').innerHTML = html;
    document.getElementById('clientCompany').innerHTML = html;
    document.getElementById('deliveryCompany').innerHTML = html;
}

function openCompanyModal() {
    editingCompanyId = null;
    document.getElementById('companyName').value = '';
    document.getElementById('companyReviewer').value = '';
    document.getElementById('companyPhone').value = '';
    openModal('companyModal');
}

function editCompany(id) {
    var c = companies.find(function(x) { return x.id === id; });
    if (c) {
        editingCompanyId = id;
        document.getElementById('companyName').value = c.name;
        document.getElementById('companyReviewer').value = c.reviewer || '';
        document.getElementById('companyPhone').value = c.phone || '';
        openModal('companyModal');
    }
}

function saveCompany() {
    var name = document.getElementById('companyName').value.trim();
    var reviewer = document.getElementById('companyReviewer').value.trim();
    var phone = document.getElementById('companyPhone').value.trim();
    
    if (!name || !reviewer || !phone) {
        showNotification('אנא מלא את כל השדות', 'error');
        return;
    }

    if (editingCompanyId) {
        db.collection('cementCompanies').doc(editingCompanyId).update({ name: name, reviewer: reviewer, phone: phone }).then(function() {
            showNotification('✅ חברה עודכנה', 'success');
            closeModal('companyModal');
            loadCementCompanies();
        }).catch(function(e) {
            showNotification('שגיאה: ' + e.message, 'error');
        });
    } else {
        db.collection('cementCompanies').add({ name: name, reviewer: reviewer, phone: phone }).then(function() {
            showNotification('✅ חברה נוספה', 'success');
            closeModal('companyModal');
            loadCementCompanies();
        }).catch(function(e) {
            showNotification('שגיאה: ' + e.message, 'error');
        });
    }
}

function deleteCompany(id) {
    if (!confirm('בטוח?')) return;
    db.collection('cementCompanies').doc(id).delete().then(function() {
        showNotification('✅ חברה נמחקה', 'success');
        loadCementCompanies();
    }).catch(function(e) {
        showNotification('שגיאה', 'error');
    });
}

// ORIGINS
function loadOrigins() {
    db.collection('origins').get().then(function(snap) {
        origins = [];
        snap.forEach(function(doc) {
            origins.push(Object.assign({ id: doc.id }, doc.data()));
        });
        renderOriginsTable();
    }).catch(function(e) {
        showNotification('שגיאה בטעינת מקורות', 'error');
    });
}

function renderOriginsTable() {
    var tbody = document.getElementById('originsTableBody');
    tbody.innerHTML = origins.map(function(o) {
        var c = companies.find(function(x) { return x.id === o.cementCompanyId; });
        return '<tr><td>' + o.name + '</td><td>' + (c ? c.name : '-') + '</td><td><div class="action-btns"><button class="action-btn edit-btn" onclick="editOrigin(\'' + o.id + '\')">✏️</button><button class="action-btn delete-btn" onclick="deleteOrigin(\'' + o.id + '\')">🗑️</button></div></td></tr>';
    }).join('');
}

function openOriginModal() {
    editingOriginId = null;
    document.getElementById('originName').value = '';
    document.getElementById('originCompany').value = '';
    openModal('originModal');
}

function editOrigin(id) {
    var o = origins.find(function(x) { return x.id === id; });
    if (o) {
        editingOriginId = id;
        document.getElementById('originName').value = o.name;
        document.getElementById('originCompany').value = o.cementCompanyId || '';
        openModal('originModal');
    }
}

function saveOrigin() {
    var name = document.getElementById('originName').value.trim();
    var cementCompanyId = document.getElementById('originCompany').value;
    
    if (!name || !cementCompanyId) {
        showNotification('אנא מלא את כל השדות', 'error');
        return;
    }

    if (editingOriginId) {
        db.collection('origins').doc(editingOriginId).update({ name: name, cementCompanyId: cementCompanyId }).then(function() {
            showNotification('✅ מקור עודכן', 'success');
            closeModal('originModal');
            loadOrigins();
        }).catch(function(e) {
            showNotification('שגיאה: ' + e.message, 'error');
        });
    } else {
        db.collection('origins').add({ name: name, cementCompanyId: cementCompanyId }).then(function() {
            showNotification('✅ מקור נוסף', 'success');
            closeModal('originModal');
            loadOrigins();
        }).catch(function(e) {
            showNotification('שגיאה: ' + e.message, 'error');
        });
    }
}

function deleteOrigin(id) {
    if (!confirm('בטוח?')) return;
    db.collection('origins').doc(id).delete().then(function() {
        showNotification('✅ מקור נמחק', 'success');
        loadOrigins();
    }).catch(function(e) {
        showNotification('שגיאה', 'error');
    });
}

// CLIENTS
function loadClients() {
    db.collection('clients').get().then(function(snap) {
        clients = [];
        snap.forEach(function(doc) {
            clients.push(Object.assign({ id: doc.id }, doc.data()));
        });
        renderClientsTable();
    }).catch(function(e) {
        showNotification('שגיאה בטעינת לקוחות', 'error');
    });
}

function renderClientsTable() {
    var tbody = document.getElementById('clientsTableBody');
    tbody.innerHTML = clients.map(function(cl) {
        var c = companies.find(function(x) { return x.id === cl.cementCompanyId; });
        var o = origins.find(function(x) { return x.id === cl.originId; });
        return '<tr><td>' + cl.name + '</td><td>' + (c ? c.name : '-') + '</td><td>' + (o ? o.name : '-') + '</td><td>' + cl.phone + '</td><td><div class="action-btns"><button class="action-btn edit-btn" onclick="editClient(\'' + cl.id + '\')">✏️</button><button class="action-btn delete-btn" onclick="deleteClient(\'' + cl.id + '\')">🗑️</button></div></td></tr>';
    }).join('');
}

function openClientModal() {
    editingClientId = null;
    document.getElementById('clientName').value = '';
    document.getElementById('clientCompany').value = '';
    document.getElementById('clientOrigin').value = '';
    document.getElementById('clientPhone').value = '';
    document.getElementById('clientAddress').value = '';
    openModal('clientModal');
}

function editClient(id) {
    var cl = clients.find(function(x) { return x.id === id; });
    if (cl) {
        editingClientId = id;
        document.getElementById('clientName').value = cl.name;
        document.getElementById('clientCompany').value = cl.cementCompanyId || '';
        document.getElementById('clientPhone').value = cl.phone || '';
        document.getElementById('clientAddress').value = cl.address || '';
        updateClientOrigins();
        document.getElementById('clientOrigin').value = cl.originId || '';
        openModal('clientModal');
    }
}

function updateClientOrigins() {
    var companyId = document.getElementById('clientCompany').value;
    var select = document.getElementById('clientOrigin');
    if (!companyId) {
        select.innerHTML = '<option value="">בחר מקור</option>';
        return;
    }
    var companyOrigins = origins.filter(function(o) { return o.cementCompanyId === companyId; });
    select.innerHTML = '<option value="">בחר מקור</option>' + companyOrigins.map(function(o) {
        return '<option value="' + o.id + '">' + o.name + '</option>';
    }).join('');
}

function saveClient() {
    var name = document.getElementById('clientName').value.trim();
    var cementCompanyId = document.getElementById('clientCompany').value;
    var originId = document.getElementById('clientOrigin').value;
    var phone = document.getElementById('clientPhone').value.trim();
    var address = document.getElementById('clientAddress').value.trim();
    
    if (!name || !cementCompanyId || !originId || !phone) {
        showNotification('אנא מלא את כל השדות', 'error');
        return;
    }

    if (editingClientId) {
        db.collection('clients').doc(editingClientId).update({ name: name, cementCompanyId: cementCompanyId, originId: originId, phone: phone, address: address }).then(function() {
            showNotification('✅ לקוח עודכן', 'success');
            closeModal('clientModal');
            loadClients();
        }).catch(function(e) {
            showNotification('שגיאה: ' + e.message, 'error');
        });
    } else {
        db.collection('clients').add({ name: name, cementCompanyId: cementCompanyId, originId: originId, phone: phone, address: address }).then(function() {
            showNotification('✅ לקוח נוסף', 'success');
            closeModal('clientModal');
            loadClients();
        }).catch(function(e) {
            showNotification('שגיאה: ' + e.message, 'error');
        });
    }
}

function deleteClient(id) {
    if (!confirm('בטוח?')) return;
    db.collection('clients').doc(id).delete().then(function() {
        showNotification('✅ לקוח נמחק', 'success');
        loadClients();
    }).catch(function(e) {
        showNotification('שגיאה', 'error');
    });
}

// DELIVERIES
function loadDeliveries() {
    db.collection('deliveries').get().then(function(snap) {
        var items = [];
        snap.forEach(function(doc) {
            items.push(Object.assign({ id: doc.id }, doc.data()));
        });
        var search = document.getElementById('searchInput').value.toLowerCase();
        if (search) {
            items = items.filter(function(d) {
                return (d.clientName || '').toLowerCase().includes(search) || (d.driverName || '').toLowerCase().includes(search);
            });
        }
        renderDeliveries(items);
    }).catch(function(e) {
        showNotification('שגיאה בטעינת משלוחים', 'error');
    });
}

function renderDeliveries(items) {
    var content = document.getElementById('deliveriesContent');
    if (!items.length) {
        content.innerHTML = '<p style="text-align: center; color: #999; padding: 40px;">אין משלוחים</p>';
        return;
    }
    content.innerHTML = items.map(function(d) {
        var company = companies.find(function(c) { return c.id === d.cementCompanyId; });
        var origin = origins.find(function(o) { return o.id === d.originId; });
        return '<div class="card"><div style="display: flex; justify-content: space-between; margin-bottom: 12px;"><strong>' + d.clientName + '</strong><span style="background: ' + (d.completed ? '#4ecdc4' : '#ffa726') + '; color: white; padding: 4px 12px; border-radius: 12px; font-size: 12px;">' + (d.completed ? 'הושלם' : 'ממתין') + '</span></div><div style="font-size: 13px; color: #666; line-height: 1.8;"><div>👤 ' + (d.driverName || '-') + ' ' + (d.driverPhone ? '(' + d.driverPhone + ')' : '') + '</div><div>🏢 ' + (company ? company.name : '-') + '</div><div>🏭 ' + (origin ? origin.name : '-') + '</div><div>📍 ' + (d.locationAddress || '-') + '</div>' + (d.approvalId ? '<div style="margin-top: 8px; color: #4ecdc4; font-weight: 600;">✓ אישור: ' + d.approvalId + '</div>' : '') + (d.actualWeight ? '<div>✓ משקל בפועל: ' + d.actualWeight + ' טון</div>' : '') + '</div>' + (d.approvalImage ? '<img src="' + d.approvalImage + '" style="width: 100%; max-width: 280px; height: 180px; object-fit: cover; border-radius: 8px; margin: 12px 0;">' : '') + '<div style="display: flex; gap: 10px; margin-top: 12px;">' + (!d.completed ? '<button class="btn btn-primary" style="flex: 1; margin: 0; padding: 10px;" onclick="openCompleteDeliveryModal(\'' + d.id + '\')">✅ השלם</button>' : '') + (d.approvalImage ? '<a href="' + d.approvalImage + '" download style="flex: 1; padding: 10px; background: #4ecdc4; color: white; border-radius: 8px; text-align: center; text-decoration: none; font-weight: 600;">⬇️</a>' : '') + '</div></div>';
    }).join('');
}

function openDeliveryModal() {
    document.getElementById('deliveryDriver').value = '';
    document.getElementById('deliveryCompany').value = '';
    document.getElementById('deliveryOrigin').innerHTML = '<option value="">בחר מקור</option>';
    document.getElementById('deliveryClient').innerHTML = '<option value="">בחר לקוח</option>';
    openModal('deliveryModal');
}

function updateDeliveryOrigins() {
    var companyId = document.getElementById('deliveryCompany').value;
    var select = document.getElementById('deliveryOrigin');
    document.getElementById('deliveryClient').innerHTML = '<option value="">בחר לקוח</option>';
    
    if (!companyId) {
        select.innerHTML = '<option value="">בחר מקור</option>';
        return;
    }
    
    var companyOrigins = origins.filter(function(o) { return o.cementCompanyId === companyId; });
    select.innerHTML = '<option value="">בחר מקור</option>' + companyOrigins.map(function(o) {
        return '<option value="' + o.id + '">' + o.name + '</option>';
    }).join('');
}

function updateDeliveryClients() {
    var companyId = document.getElementById('deliveryCompany').value;
    var originId = document.getElementById('deliveryOrigin').value;
    var select = document.getElementById('deliveryClient');
    
    if (!originId) {
        select.innerHTML = '<option value="">בחר לקוח</option>';
        return;
    }
    
    var filteredClients = clients.filter(function(c) { return c.cementCompanyId === companyId && c.originId === originId; });
    select.innerHTML = '<option value="">בחר לקוח</option>' + filteredClients.map(function(c) {
        return '<option value="' + c.id + '">' + c.name + ' - ' + c.phone + '</option>';
    }).join('');
}

function saveDelivery() {
    var driverId = document.getElementById('deliveryDriver').value;
    var clientId = document.getElementById('deliveryClient').value;
    
    if (!driverId || !clientId) {
        showNotification('אנא בחר נהג ולקוח', 'error');
        return;
    }

    var driver = drivers.find(function(d) { return d.id === driverId; });
    var client = clients.find(function(c) { return c.id === clientId; });
    
    db.collection('deliveries').add({
        driverId: driverId,
        driverName: driver.name,
        driverPhone: driver.phone,
        clientId: clientId,
        clientName: client.name,
        locationAddress: client.address,
        cementCompanyId: client.cementCompanyId,
        originId: client.originId,
        status: 'ממתין',
        completed: false,
        createdAt: new Date()
    }).then(function() {
        showNotification('✅ משלוח נוצר', 'success');
        closeModal('deliveryModal');
        loadDeliveries();
    }).catch(function(e) {
        showNotification('שגיאה: ' + e.message, 'error');
    });
}

function openCompleteDeliveryModal(id) {
    completingDeliveryId = id;
    document.getElementById('completionApprovalId').value = '';
    document.getElementById('completionActualWeight').value = '';
    document.getElementById('completionImage').value = '';
    document.getElementById('completionImagePreview').style.display = 'none';
    openModal('completeDeliveryModal');
}

document.getElementById('completionImage').addEventListener('change', function(e) {
    if (e.target.files[0]) {
        var reader = new FileReader();
        reader.onload = function(evt) {
            document.getElementById('completionImagePreview').src = evt.target.result;
            document.getElementById('completionImagePreview').style.display = 'block';
        };
        reader.readAsDataURL(e.target.files[0]);
    }
});

function completeDelivery() {
    var approvalId = document.getElementById('completionApprovalId').value.trim();
    var actualWeight = parseFloat(document.getElementById('completionActualWeight').value);
    var imageFile = document.getElementById('completionImage').files[0];
    
    if (!approvalId || !actualWeight || !imageFile) {
        showNotification('אנא מלא את כל השדות', 'error');
        return;
    }

    var storageRef = storage.ref('deliveries/' + completingDeliveryId + '/' + Date.now() + '_' + imageFile.name);
    storageRef.put(imageFile).then(function() {
        return storageRef.getDownloadURL();
    }).then(function(imageUrl) {
        return db.collection('deliveries').doc(completingDeliveryId).update({
            approvalId: approvalId,
            actualWeight: actualWeight,
            approvalImage: imageUrl,
            status: 'הושלם',
            completed: true,
            completedAt: new Date()
        });
    }).then(function() {
        showNotification('✅ משלוח הושלם', 'success');
        closeModal('completeDeliveryModal');
        loadDeliveries();
    }).catch(function(e) {
        showNotification('שגיאה: ' + e.message, 'error');
    });
}

function switchView(view, event) {
    event.target.classList.add('active');
    var tabs = document.querySelectorAll('.tab-btn');
    for (var i = 0; i < tabs.length; i++) {
        if (tabs[i] !== event.target) tabs[i].classList.remove('active');
    }
    var sections = document.querySelectorAll('.view-section');
    for (var i = 0; i < sections.length; i++) {
        sections[i].classList.remove('active');
    }
    document.getElementById(view + 'View').classList.add('active');
    
    if (view === 'dashboard') loadDashboard();
    else if (view === 'deliveries') {
        loadDeliveries();
        document.getElementById('searchInput').addEventListener('input', loadDeliveries);
    }
    else if (view === 'drivers') loadDrivers();
    else if (view === 'companies') loadCementCompanies();
    else if (view === 'origins') loadOrigins();
    else if (view === 'clients') loadClients();
}

function loadDashboard() {
    db.collection('deliveries').get().then(function(snap) {
        var items = [];
        snap.forEach(function(doc) {
            items.push(doc.data());
        });
        var total = items.length;
        var completed = items.filter(function(d) { return d.completed; }).length;
        var pending = total - completed;
        
        document.getElementById('dashboardContent').innerHTML = '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 24px;"><div class="card" style="text-align: center;"><div style="font-size: 36px; font-weight: 700; color: #667eea; margin-bottom: 8px;">' + total + '</div><div style="color: #999; font-size: 14px;">סה״כ משלוחים</div></div><div class="card" style="text-align: center;"><div style="font-size: 36px; font-weight: 700; color: #4ecdc4; margin-bottom: 8px;">' + completed + '</div><div style="color: #999; font-size: 14px;">הושלמו</div></div><div class="card" style="text-align: center;"><div style="font-size: 36px; font-weight: 700; color: #ffa726; margin-bottom: 8px;">' + pending + '</div><div style="color: #999; font-size: 14px;">ממתינים</div></div></div>';
    }).catch(function(e) {
        showNotification('שגיאה', 'error');
    });
}

// AUTHENTICATION
var appInitialized = false;

function signInWithGoogle() {
    var provider = new firebase.auth.GoogleAuthProvider();
    document.getElementById('loginError').textContent = '';
    firebase.auth().signInWithPopup(provider).catch(function(e) {
        document.getElementById('loginError').textContent = 'שגיאה בהתחברות: ' + e.message;
    });
}

function signInWithEmail() {
    var email = document.getElementById('loginEmail').value.trim();
    var password = document.getElementById('loginPassword').value;
    var errorBox = document.getElementById('loginError');
    errorBox.textContent = '';
    if (!email || !password) {
        errorBox.textContent = 'אנא הזן אימייל וסיסמה';
        return;
    }
    firebase.auth().signInWithEmailAndPassword(email, password).then(function() {
        document.getElementById('loginPassword').value = '';
    }).catch(function() {
        errorBox.textContent = 'אימייל או סיסמה שגויים';
    });
}

function signOutUser() {
    firebase.auth().signOut();
}

function showLogin() {
    document.getElementById('loginScreen').style.display = 'flex';
    document.getElementById('appContainer').style.display = 'none';
}

function showApp() {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('appContainer').style.display = 'flex';
}

firebase.auth().onAuthStateChanged(function(user) {
    if (user) {
        showApp();
        if (!appInitialized) {
            appInitialized = true;
            initialize();
        }
    } else {
        appInitialized = false;
        showLogin();
    }
});

// INITIALIZE APP (runs after sign-in)
function initialize() {
    loadDrivers();
    loadCementCompanies();
    loadOrigins();
    loadClients();
    loadDashboard();
}
