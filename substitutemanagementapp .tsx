import React, { useState, useEffect, useRef, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, onSnapshot, updateDoc, deleteDoc, addDoc } from 'firebase/firestore';
import { 
  User, Users, FileText, PlusCircle, LogOut, Calendar, Clock, 
  CheckCircle, PenTool, Trash2, Printer, AlertCircle, Search, Filter, CheckSquare 
} from 'lucide-react';

// --- School Logo Component ---
const SchoolLogo = ({ className = "w-12 h-12" }) => (
  <svg className={className} viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
    {/* Outer Ring - Yellow & Green */}
    <circle cx="100" cy="85" r="75" fill="#facc15" stroke="#15803d" strokeWidth="3" />
    <circle cx="100" cy="85" r="68" fill="#ffffff" stroke="#16a34a" strokeWidth="2" />
    <circle cx="100" cy="85" r="62" fill="#dcfce7" stroke="#15803d" strokeWidth="2" />
    
    {/* Central Leaf/Water Drop Emblem Motif */}
    <path 
      d="M100 25 C125 50, 140 75, 140 95 C140 120, 120 138, 100 138 C80 138, 60 120, 60 95 C60 75, 75 50, 100 25 Z" 
      fill="#16a34a" 
      stroke="#14532d" 
      strokeWidth="2" 
    />
    <path 
      d="M100 35 C115 58, 128 78, 128 95 C128 112, 115 125, 100 125 C85 125, 72 112, 72 95 C72 78, 85 58, 100 35 Z" 
      fill="#15803d" 
    />
    {/* Inner Leaf Highlights */}
    <path d="M100 40 C85 65, 80 85, 85 105 C90 90, 100 70, 105 55 Z" fill="#bbf7d0" />
    <circle cx="92" cy="78" r="4" fill="#ffffff" opacity="0.8" />
    
    {/* Concentric Green Swirls */}
    <path d="M50 85 A35 35 0 0 1 110 52" stroke="#16a34a" strokeWidth="6" strokeLinecap="round" fill="none" />
    <path d="M150 85 A35 35 0 0 1 90 118" stroke="#16a34a" strokeWidth="6" strokeLinecap="round" fill="none" />

    {/* Ribbon Banner at Bottom */}
    <path 
      d="M20 150 C20 145, 35 138, 100 138 C165 138, 180 145, 180 150 C190 155, 195 170, 180 178 C165 172, 135 178, 100 178 C65 178, 35 172, 20 178 C5 170, 10 155, 20 150 Z" 
      fill="#ffffff" 
      stroke="#15803d" 
      strokeWidth="3" 
    />
    {/* Ribbon Tails */}
    <path d="M15 152 L5 162 L18 170 Z" fill="#15803d" />
    <path d="M185 152 L195 162 L182 170 Z" fill="#15803d" />
    
    {/* Ribbon Text */}
    <text x="100" y="156" textAnchor="middle" fill="#14532d" fontSize="11" fontWeight="bold" fontFamily="sans-serif">
      น้ำยืนวิทยา
    </text>
    <text x="100" y="170" textAnchor="middle" fill="#14532d" fontSize="10" fontWeight="bold" fontFamily="sans-serif">
      อุบลราชธานี
    </text>
  </svg>
);

// --- Constants & Config ---
const DEPARTMENTS = [
  'ภาษาไทย',
  'คณิตศาสตร์',
  'วิทยาศาสตร์และเทคโนโลยี',
  'สังคมศึกษา ศาสนาและวัฒนธรรม',
  'สุขศึกษาและพลศึกษา',
  'ศิลปะ',
  'การงานอาชีพ',
  'ภาษาต่างประเทศ'
];

const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8];

// Firebase Setup
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'namyuen-sub-app';

// --- Components ---

const Modal = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 print:hidden">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-4 border-b flex justify-between items-center bg-gray-50">
          <h3 className="text-lg font-bold text-gray-800">{title}</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-red-500 font-bold text-xl">&times;</button>
        </div>
        <div className="p-4 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
};

const SignaturePad = ({ onSave, onCancel }) => {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#000000';
      
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
    }
  }, []);

  const getCoordinates = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    if (e.touches && e.touches.length > 0) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top
      };
    }
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const startDrawing = (e) => {
    e.preventDefault();
    const { x, y } = getCoordinates(e);
    const ctx = canvasRef.current.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e) => {
    e.preventDefault();
    if (!isDrawing) return;
    const { x, y } = getCoordinates(e);
    const ctx = canvasRef.current.getContext('2d');
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const handleSave = () => {
    const dataUrl = canvasRef.current.toDataURL('image/png');
    onSave(dataUrl);
  };

  return (
    <div className="flex flex-col items-center">
      <div className="border-2 border-gray-300 rounded-lg overflow-hidden bg-gray-50 mb-4 w-full touch-none">
        <canvas
          ref={canvasRef}
          className="w-full h-48 cursor-crosshair"
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
        />
      </div>
      <div className="flex gap-2 w-full">
        <button onClick={clearCanvas} className="flex-1 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition">ล้างลายเซ็น</button>
        <button onClick={onCancel} className="flex-1 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition">ยกเลิก</button>
        <button onClick={handleSave} className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">บันทึกลายเซ็น</button>
      </div>
    </div>
  );
};

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [isFirebaseLoaded, setIsFirebaseLoaded] = useState(false);
  
  const [teachers, setTeachers] = useState([]);
  const [records, setRecords] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error("Firebase Auth Error:", err);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setIsFirebaseLoaded(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!firebaseUser) return;

    const teachersRef = collection(db, 'artifacts', appId, 'public', 'data', 'teachers');
    const unsubTeachers = onSnapshot(teachersRef, (snapshot) => {
      const teachersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      teachersData.sort((a, b) => 
        (a.username || '').localeCompare(b.username || '', undefined, { numeric: true, sensitivity: 'base' })
      );
      setTeachers(teachersData);
      
      if (teachersData.length === 0) {
        addDoc(teachersRef, {
          name: 'ผู้ดูแลระบบ',
          username: 'admin',
          password: '1234',
          role: 'admin',
          createdAt: new Date().toISOString()
        });
      }
    }, (err) => console.error(err));

    const recordsRef = collection(db, 'artifacts', appId, 'public', 'data', 'substitutes');
    const unsubRecords = onSnapshot(recordsRef, (snapshot) => {
      const recordsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      recordsData.sort((a, b) => new Date(b.date) - new Date(a.date));
      setRecords(recordsData);
    }, (err) => console.error(err));

    return () => {
      unsubTeachers();
      unsubRecords();
    };
  }, [firebaseUser]);

  if (!isFirebaseLoaded) {
    return <div className="min-h-screen flex items-center justify-center bg-blue-50">กำลังโหลดระบบ...</div>;
  }

  if (!currentUser) {
    return <LoginScreen teachers={teachers} onLogin={setCurrentUser} />;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      <header className="bg-blue-800 text-white p-4 shadow-md print:hidden">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            {}
            <div className="bg-white p-1.5 rounded-full shadow-inner flex items-center justify-center">
              <SchoolLogo className="w-9 h-9" />
            </div>
            <div>
              <h1 className="text-xl font-bold">ระบบจัดการสอนแทน</h1>
              <p className="text-blue-200 text-sm">โรงเรียนน้ำยืนวิทยา อุบลราชธานี</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="font-semibold">{currentUser.name}</p>
              <p className="text-xs text-blue-200 capitalize">สถานะ: {currentUser.role === 'admin' ? 'ผู้ดูแลระบบ' : 'ครูผู้สอน'}</p>
            </div>
            <button 
              onClick={() => setCurrentUser(null)}
              className="p-2 hover:bg-blue-700 rounded-full transition flex items-center gap-2 text-sm"
            >
              <LogOut className="w-5 h-5" />
              <span className="hidden sm:inline">ออกจากระบบ</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto p-4 sm:p-6 print:p-0">
        {currentUser.role === 'admin' ? (
          <AdminDashboard teachers={teachers} records={records} />
        ) : (
          <TeacherDashboard teachers={teachers} records={records} currentUser={currentUser} />
        )}
      </main>
      
      <footer className="bg-gray-100 text-center py-4 text-sm text-gray-500 print:hidden">
        &copy; {new Date().getFullYear()} โรงเรียนน้ำยืนวิทยา
      </footer>
    </div>
  );
}

function LoginScreen({ teachers, onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = (e) => {
    e.preventDefault();
    setError('');
    
    const user = teachers.find(t => t.username === username && t.password === password);
    if (user) {
      onLogin(user);
    } else {
      setError('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 to-white p-4">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md">
        {}
        <div className="text-center mb-8">
          <div className="bg-gradient-to-b from-green-50 to-blue-50 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-3 shadow-md border border-green-200 p-2">
            <SchoolLogo className="w-20 h-20" />
          </div>
          <h1 className="text-2xl font-bold text-gray-800">ระบบจัดการสอนแทน</h1>
          <p className="text-blue-700 font-semibold text-sm">โรงเรียนน้ำยืนวิทยา อุบลราชธานี</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm text-center border border-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อผู้ใช้งาน (Username)</label>
            <input 
              type="text" 
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              value={username}
              onChange={e => setUsername(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">รหัสผ่าน (Password)</label>
            <input 
              type="password" 
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>
          <button 
            type="submit" 
            className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition shadow-md mt-4"
          >
            เข้าสู่ระบบ
          </button>
        </form>
      </div>
    </div>
  );
}

function AdminDashboard({ teachers, records }) {
  const [activeTab, setActiveTab] = useState('reports');

  return (
    <div className="w-full">
      <div className="flex gap-2 mb-6 border-b border-gray-200 print:hidden overflow-x-auto">
        <button 
          onClick={() => setActiveTab('reports')}
          className={`py-3 px-6 font-medium text-sm flex items-center gap-2 whitespace-nowrap transition-colors border-b-2 ${activeTab === 'reports' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
          <FileText className="w-4 h-4" /> สรุปรายงานการสอนแทน
        </button>
        <button 
          onClick={() => setActiveTab('teachers')}
          className={`py-3 px-6 font-medium text-sm flex items-center gap-2 whitespace-nowrap transition-colors border-b-2 ${activeTab === 'teachers' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
          <User className="w-4 h-4" /> จัดการข้อมูลครูผู้สอน
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 print:border-none print:shadow-none">
        {activeTab === 'reports' ? (
          <AdminReports records={records} teachers={teachers} />
        ) : (
          <AdminTeachers teachers={teachers} />
        )}
      </div>
    </div>
  );
}

function AdminTeachers({ teachers }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  
  const sortedTeachers = useMemo(() => {
    return [...teachers].sort((a, b) => 
      (a.username || '').localeCompare(b.username || '', undefined, { numeric: true, sensitivity: 'base' })
    );
  }, [teachers]);

  const [formData, setFormData] = useState({
    name: '',
    username: '',
    password: '',
    department: '',
    role: 'teacher'
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'teachers', editingId), formData);
      } else {
        await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'teachers'), {
          ...formData,
          createdAt: new Date().toISOString()
        });
      }
      setIsModalOpen(false);
      setFormData({ name: '', username: '', password: '', department: '', role: 'teacher' });
      setEditingId(null);
    } catch (err) {
      console.error("Error saving teacher:", err);
    }
  };

  const handleEdit = (t) => {
    setFormData({ name: t.name, username: t.username, password: t.password, department: t.department || '', role: t.role });
    setEditingId(t.id);
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'teachers', id));
    } catch (err) {
      console.error("Error deleting teacher:", err);
    }
  };

  const handleImport = async () => {
    setIsImporting(true);
    try {
      const lines = importText.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (!line.trim()) continue;
        
        const parts = line.split('\t'); 
        if (parts.length >= 2) { 
          const name = parts[0]?.trim();
          const username = parts[1]?.trim();
          const password = parts[2]?.trim() || '1234'; 
          const department = parts[3]?.trim() || ''; 
          
          if (name && username) {
             await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'teachers'), {
               name, 
               username, 
               password, 
               department, 
               role: 'teacher', 
               createdAt: new Date().toISOString() 
             });
          }
        }
      }
      setIsImportModalOpen(false);
      setImportText('');
    } catch (err) {
      console.error("Import error:", err);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="p-4 sm:p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-gray-800">รายชื่อครูและบุคลากร</h2>
        <div className="flex gap-2">
          <button 
            onClick={() => setIsImportModalOpen(true)}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition"
          >
            <FileText className="w-4 h-4" /> นำเข้าจาก Excel
          </button>
          <button 
            onClick={() => {
              setFormData({ name: '', username: '', password: '', department: '', role: 'teacher' });
              setEditingId(null);
              setIsModalOpen(true);
            }}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition"
          >
            <PlusCircle className="w-4 h-4" /> เพิ่มรายชื่อ
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 text-gray-600 text-sm border-b">
              <th className="p-3 font-semibold">ชื่อ-นามสกุล</th>
              <th className="p-3 font-semibold">กลุ่มสาระฯ</th>
              <th className="p-3 font-semibold">Username</th>
              <th className="p-3 font-semibold">รหัสผ่าน</th>
              <th className="p-3 font-semibold">สิทธิ์</th>
              <th className="p-3 font-semibold text-right">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {sortedTeachers.map(t => (
              <tr key={t.id} className="hover:bg-gray-50 transition">
                <td className="p-3 text-sm">{t.name}</td>
                <td className="p-3 text-sm text-gray-600">{t.department || '-'}</td>
                <td className="p-3 text-sm font-mono text-blue-600">{t.username}</td>
                <td className="p-3 text-sm font-mono text-gray-500">{t.password}</td>
                <td className="p-3 text-sm">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${t.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-green-100 text-green-700'}`}>
                    {t.role === 'admin' ? 'Admin' : 'Teacher'}
                  </span>
                </td>
                <td className="p-3 text-right">
                  <div className="flex justify-end gap-2">
                    <button onClick={() => handleEdit(t)} className="p-1.5 text-blue-600 hover:bg-blue-100 rounded-md transition">
                      <PenTool className="w-4 h-4" />
                    </button>
                    {t.username !== 'admin' && (
                       <button onClick={() => handleDelete(t.id)} className="p-1.5 text-red-600 hover:bg-red-100 rounded-md transition" title="ลบข้อมูล">
                         <Trash2 className="w-4 h-4" />
                       </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {teachers.length === 0 && (
              <tr><td colSpan="6" className="p-8 text-center text-gray-500">ยังไม่มีข้อมูล</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "แก้ไขข้อมูลครู" : "เพิ่มรายชื่อครู"}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อ-นามสกุล</label>
            <input type="text" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-2 border rounded-lg outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อผู้ใช้งาน (Username)</label>
            <input type="text" required value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} className="w-full p-2 border rounded-lg outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">รหัสผ่าน (Password)</label>
            <input type="text" required value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full p-2 border rounded-lg outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">กลุ่มสาระการเรียนรู้</label>
            <select value={formData.department} onChange={e => setFormData({...formData, department: e.target.value})} className="w-full p-2 border rounded-lg outline-none focus:border-blue-500">
              <option value="">-- ไม่ระบุ --</option>
              {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">สิทธิ์การใช้งาน</label>
            <select value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} className="w-full p-2 border rounded-lg outline-none focus:border-blue-500">
              <option value="teacher">ครูผู้สอน (Teacher)</option>
              <option value="admin">ผู้ดูแลระบบ (Admin)</option>
            </select>
          </div>
          <div className="pt-4 flex justify-end gap-2">
            <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200">ยกเลิก</button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">บันทึกข้อมูล</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={isImportModalOpen} onClose={() => !isImporting && setIsImportModalOpen(false)} title="นำเข้าข้อมูลครูจากไฟล์ Excel">
        <div className="space-y-4">
          <div className="text-sm text-gray-600 bg-blue-50 p-3 rounded-lg border border-blue-100">
            <p className="font-semibold mb-1">คำแนะนำการนำเข้าจากไฟล์ Excel:</p>
            <ol className="list-decimal pl-5 space-y-1">
              <li>เปิดไฟล์ Excel ของคุณ</li>
              <li>คัดลอกข้อมูล 4 คอลัมน์ตามลำดับ: <strong>ชื่อ-สกุล | Username | รหัสผ่าน | กลุ่มสาระฯ</strong></li>
              <li>นำมาวาง (Paste) ลงในช่องว่างด้านล่างนี้</li>
            </ol>
          </div>
          <div>
            <textarea 
              value={importText}
              onChange={e => setImportText(e.target.value)}
              placeholder="วางข้อมูลจาก Excel ที่นี่..."
              className="w-full h-48 p-3 border rounded-lg outline-none focus:border-blue-500 font-mono text-sm whitespace-pre"
              disabled={isImporting}
            ></textarea>
          </div>
          <div className="pt-4 flex justify-end gap-2">
            <button type="button" onClick={() => setIsImportModalOpen(false)} disabled={isImporting} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50">ยกเลิก</button>
            <button type="button" onClick={handleImport} disabled={isImporting || !importText.trim()} className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2">
              {isImporting ? 'กำลังนำเข้า...' : 'เริ่มนำเข้าข้อมูล'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function AdminReports({ records, teachers }) {
  const [viewMode, setViewMode] = useState('daily'); // 'daily' or 'monthly'
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0]);
  const [filterMonth, setFilterMonth] = useState(new Date().toISOString().slice(0, 7));
  const [filterDept, setFilterDept] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const getTeacherName = (id) => {
    const t = teachers.find(t => t.id === id);
    return t ? t.name : 'ไม่ทราบชื่อ';
  };

  const filteredRecords = useMemo(() => {
    return records.filter(r => {
      let matchDate = true;
      if (viewMode === 'daily' && filterDate) {
        matchDate = r.date === filterDate;
      } else if (viewMode === 'monthly' && filterMonth) {
        matchDate = r.date.startsWith(filterMonth);
      }

      let matchDept = true;
      if (filterDept) {
        matchDept = r.department === filterDept;
      }

      let matchSearch = true;
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const absentName = getTeacherName(r.absentTeacherId).toLowerCase();
        const subject = (r.subject || '').toLowerCase();
        const grade = (r.grade || '').toLowerCase();
        const room = (r.room || '').toLowerCase();
        const subNames = (r.periods || []).map(p => getTeacherName(p.subTeacherId).toLowerCase()).join(' ');
        matchSearch = absentName.includes(term) || subject.includes(term) || grade.includes(term) || room.includes(term) || subNames.includes(term);
      }

      return matchDate && matchDept && matchSearch;
    });
  }, [records, viewMode, filterDate, filterMonth, filterDept, searchTerm, teachers]);

  const stats = useMemo(() => {
    let totalEntries = filteredRecords.length;
    let totalPeriods = 0;
    let signedPeriods = 0;

    filteredRecords.forEach(r => {
      if (Array.isArray(r.periods)) {
        totalPeriods += r.periods.length;
        r.periods.forEach(p => {
          if (p.signature) signedPeriods++;
        });
      }
    });

    let pendingPeriods = totalPeriods - signedPeriods;
    let percentComplete = totalPeriods > 0 ? Math.round((signedPeriods / totalPeriods) * 100) : 0;

    return { totalEntries, totalPeriods, signedPeriods, pendingPeriods, percentComplete };
  }, [filteredRecords]);

  const setQuickDate = (offsetDays) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    setFilterDate(d.toISOString().split('T')[0]);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="p-4 sm:p-6 print:p-0">
      {/* Top Header & View Mode Switcher */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 print:hidden">
        <div>
          <h2 className="text-xl font-bold text-gray-800">สรุปรายงานการสอนแทน</h2>
          <p className="text-xs text-gray-500 mt-1">ตรวจสอบและพิมพ์รายงานการสอนแทนประจำวัน / ประจำเดือน</p>
        </div>

        <div className="flex bg-gray-100 p-1 rounded-xl w-full md:w-auto">
          <button
            onClick={() => setViewMode('daily')}
            className={`flex-1 md:flex-none px-4 py-2 rounded-lg text-sm font-semibold transition ${
              viewMode === 'daily' ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            🗓️ สรุปรายวัน
          </button>
          <button
            onClick={() => setViewMode('monthly')}
            className={`flex-1 md:flex-none px-4 py-2 rounded-lg text-sm font-semibold transition ${
              viewMode === 'monthly' ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            📊 สรุปรายเดือน / พิมพ์ PDF
          </button>
        </div>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6 print:hidden">
        <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl flex items-center gap-3">
          <div className="bg-blue-500 text-white p-3 rounded-lg">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-blue-600 font-medium">รายการจัดสอนแทน</p>
            <p className="text-xl font-bold text-blue-900">{stats.totalEntries} <span className="text-xs font-normal">รายการ</span></p>
          </div>
        </div>

        <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-xl flex items-center gap-3">
          <div className="bg-indigo-500 text-white p-3 rounded-lg">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-indigo-600 font-medium">รวมคาบสอนแทน</p>
            <p className="text-xl font-bold text-indigo-900">{stats.totalPeriods} <span className="text-xs font-normal">คาบ</span></p>
          </div>
        </div>

        <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-xl flex items-center gap-3">
          <div className="bg-emerald-500 text-white p-3 rounded-lg">
            <CheckCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-emerald-600 font-medium">เซ็นชื่อเรียบร้อย</p>
            <p className="text-xl font-bold text-emerald-900">{stats.signedPeriods} <span className="text-xs font-normal">คาบ ({stats.percentComplete}%)</span></p>
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-100 p-4 rounded-xl flex items-center gap-3">
          <div className="bg-amber-500 text-white p-3 rounded-lg">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-amber-600 font-medium">รอเซ็นชื่อออนไลน์</p>
            <p className="text-xl font-bold text-amber-900">{stats.pendingPeriods} <span className="text-xs font-normal">คาบ</span></p>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 mb-6 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between print:hidden">
        <div className="flex flex-wrap gap-2 items-center flex-1">
          {viewMode === 'daily' ? (
            <div className="flex flex-wrap gap-2 items-center">
              <input 
                type="date" 
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="p-2 border border-gray-300 rounded-lg text-sm bg-white font-medium outline-none focus:border-blue-500"
              />
              <button onClick={() => setQuickDate(0)} className="px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-medium hover:bg-gray-100">วันนี้</button>
              <button onClick={() => setQuickDate(-1)} className="px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-medium hover:bg-gray-100">เมื่อวาน</button>
              <button onClick={() => setQuickDate(1)} className="px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-medium hover:bg-gray-100">พรุ่งนี้</button>
            </div>
          ) : (
            <input 
              type="month" 
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
              className="p-2 border border-gray-300 rounded-lg text-sm bg-white font-medium outline-none focus:border-blue-500"
            />
          )}

          <select 
            value={filterDept}
            onChange={(e) => setFilterDept(e.target.value)}
            className="p-2 border border-gray-300 rounded-lg text-sm bg-white font-medium outline-none focus:border-blue-500"
          >
            <option value="">ทุกกลุ่มสาระ</option>
            {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>

          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
            <input 
              type="text" 
              placeholder="ค้นหาชื่อครู, วิชา, ห้อง..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {viewMode === 'monthly' && (
          <button 
            onClick={handlePrint}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition"
          >
            <Printer className="w-4 h-4" /> พิมพ์รายงาน (PDF)
          </button>
        )}
      </div>

      {/* Print Header (Visible only when printing) */}
      {}
      <div className="hidden print:block text-center mb-6">
        <div className="flex justify-center mb-2">
          <SchoolLogo className="w-20 h-20" />
        </div>
        <h1 className="text-2xl font-bold">รายงานสรุปการจัดสอนแทน</h1>
        <h2 className="text-xl font-semibold">โรงเรียนน้ำยืนวิทยา อุบลราชธานี</h2>
        <p className="mt-2 text-gray-600">
          ประจำเดือน {filterMonth ? new Date(filterMonth).toLocaleDateString('th-TH', { month: 'long', year: 'numeric' }) : 'ทั้งหมด'} 
          {filterDept ? ` กลุ่มสาระฯ ${filterDept}` : ''}
        </p>
      </div>

      {/* Report Table */}
      <div className="overflow-x-auto print:overflow-visible">
        <table className="w-full text-left border-collapse border border-gray-200 print:border-black">
          <thead>
            <tr className="bg-gray-50 text-gray-700 text-sm border-b border-gray-200 print:border-black print:bg-white">
              <th className="p-3 border-r border-gray-200 print:border-black font-semibold w-28">วันที่</th>
              <th className="p-3 border-r border-gray-200 print:border-black font-semibold min-w-[140px]">ครูประจำวิชา (ผู้ลา/ไม่อยู่)</th>
              <th className="p-3 border-r border-gray-200 print:border-black font-semibold">กลุ่มสาระฯ</th>
              <th className="p-3 border-r border-gray-200 print:border-black font-semibold">รหัสวิชา / ชั้น / ห้อง</th>
              <th className="p-3 font-semibold min-w-[280px]">ผู้สอนแทน (คาบ) & ลายเซ็น</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 print:divide-black border-b border-gray-200 print:border-black">
            {filteredRecords.map(r => {
              const allSigned = r.periods.every(p => p.signature);
              const signedCount = r.periods.filter(p => p.signature).length;

              return (
                <tr key={r.id} className="hover:bg-gray-50 print:hover:bg-transparent transition text-sm">
                  <td className="p-3 border-r border-gray-200 print:border-black align-top">
                    <div className="font-medium text-gray-900">
                      {new Date(r.date).toLocaleDateString('th-TH', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </div>
                    <div className="mt-1 print:hidden">
                      {allSigned ? (
                        <span className="inline-block text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                          เซ็นครบแล้ว
                        </span>
                      ) : (
                        <span className="inline-block text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-bold">
                          รอเซ็น ({signedCount}/{r.periods.length})
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="p-3 border-r border-gray-200 print:border-black align-top font-medium text-red-600">
                    {getTeacherName(r.absentTeacherId)}
                  </td>
                  <td className="p-3 border-r border-gray-200 print:border-black align-top text-gray-600">
                    {r.department}
                  </td>
                  <td className="p-3 border-r border-gray-200 print:border-black align-top">
                    <div className="font-semibold text-gray-800">{r.subject}</div>
                    <div className="text-gray-500 text-xs mt-0.5">ชั้น {r.grade} | ห้อง {r.room}</div>
                  </td>
                  <td className="p-3 align-top">
                    <div className="space-y-2">
                      {r.periods.map((p, idx) => (
                        <div key={idx} className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-gray-50 print:bg-white p-2 rounded-lg border border-gray-100 print:border-none print:p-0 print:mb-2 gap-2">
                          <div className="flex items-center gap-2">
                            <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-xs font-bold print:border print:border-black print:bg-transparent print:text-black">
                              คาบ {p.period}
                            </span>
                            <span className="font-medium text-gray-800">{getTeacherName(p.subTeacherId)}</span>
                          </div>
                          <div className="min-w-[100px] h-9 border-b border-dashed border-gray-300 print:border-black flex items-end justify-center">
                            {p.signature ? (
                              <img src={p.signature} alt="ลายเซ็น" className="h-7 object-contain mix-blend-multiply" />
                            ) : (
                              <span className="text-[11px] text-amber-500 print:text-transparent italic">ยังไม่เซ็น</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </td>
                </tr>
              );
            })}
            {filteredRecords.length === 0 && (
              <tr>
                <td colSpan="5" className="p-10 text-center text-gray-500">
                  <Calendar className="w-10 h-10 mx-auto text-gray-300 mb-2" />
                  <p className="font-medium">ไม่พบรายการสอนแทนในเงื่อนไขที่เลือก</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TeacherDashboard({ teachers, records, currentUser }) {
  const [activeTab, setActiveTab] = useState('list');

  return (
    <div className="w-full">
      <div className="flex gap-2 mb-6 border-b border-gray-200 overflow-x-auto">
        <button 
          onClick={() => setActiveTab('list')}
          className={`py-3 px-6 font-medium text-sm flex items-center gap-2 whitespace-nowrap transition-colors border-b-2 ${activeTab === 'list' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
          <Calendar className="w-4 h-4" /> สรุปรายการจัดสอนแทนประจำวัน
        </button>
        <button 
          onClick={() => setActiveTab('new')}
          className={`py-3 px-6 font-medium text-sm flex items-center gap-2 whitespace-nowrap transition-colors border-b-2 ${activeTab === 'new' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
          <PlusCircle className="w-4 h-4" /> บันทึกจัดสอนแทน
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        {activeTab === 'new' ? (
          <TeacherForm teachers={teachers} currentUser={currentUser} onSuccess={() => setActiveTab('list')} />
        ) : (
          <TeacherSchedule records={records} teachers={teachers} currentUser={currentUser} />
        )}
      </div>
    </div>
  );
}

function TeacherForm({ teachers, currentUser, onSuccess }) {
  const [formData, setFormData] = useState({
    absentTeacherId: '',
    assigningTeacherId: currentUser.id,
    department: '',
    subject: '',
    grade: '',
    room: '',
    date: new Date().toISOString().split('T')[0],
  });

  const [periodSelections, setPeriodSelections] = useState([
    { period: 1, subTeacherId: '' }
  ]);

  const handleAddPeriod = () => {
    if (periodSelections.length < 8) {
      const nextPeriod = periodSelections.length > 0 ? Math.max(...periodSelections.map(p => p.period)) + 1 : 1;
      setPeriodSelections([...periodSelections, { period: nextPeriod > 8 ? 8 : nextPeriod, subTeacherId: '' }]);
    }
  };

  const handleRemovePeriod = (index) => {
    const newArr = [...periodSelections];
    newArr.splice(index, 1);
    setPeriodSelections(newArr);
  };

  const handlePeriodChange = (index, field, value) => {
    const newArr = [...periodSelections];
    newArr[index][field] = field === 'period' ? parseInt(value) : value;
    setPeriodSelections(newArr);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (periodSelections.length === 0) return alert("กรุณาเพิ่มคาบเรียนอย่างน้อย 1 คาบ");
    const incompletePeriod = periodSelections.find(p => !p.period || !p.subTeacherId);
    if (incompletePeriod) return alert("กรุณาระบุคาบเรียนและครูผู้สอนแทนให้ครบถ้วน");

    try {
      const dataToSave = {
        ...formData,
        periods: periodSelections.map(p => ({
          period: p.period,
          subTeacherId: p.subTeacherId,
          signature: null
        })),
        createdAt: new Date().toISOString()
      };
      
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'substitutes'), dataToSave);
      onSuccess();
    } catch (err) {
      console.error("Error saving record:", err);
    }
  };

  return (
    <div className="p-4 sm:p-8 max-w-3xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center border-b pb-4">แบบบันทึกการจัดสอนแทน</h2>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl border border-gray-100">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">1. ชื่อครูประจำวิชา (ผู้ลา/ไม่อยู่)</label>
            <select required value={formData.absentTeacherId} onChange={e => setFormData({...formData, absentTeacherId: e.target.value})} className="w-full p-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white">
              <option value="">-- เลือกครู --</option>
              {teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">2. ผู้จัดสอนแทน (ผู้บันทึก)</label>
            <select required value={formData.assigningTeacherId} onChange={e => setFormData({...formData, assigningTeacherId: e.target.value})} className="w-full p-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white">
              {teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-sm font-semibold text-gray-700 mb-2">3. กลุ่มสาระการเรียนรู้</label>
            <select required value={formData.department} onChange={e => setFormData({...formData, department: e.target.value})} className="w-full p-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
              <option value="">-- เลือกกลุ่มสาระ --</option>
              {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-semibold text-gray-700 mb-2">4. รายวิชา / รหัสวิชา</label>
            <input type="text" required placeholder="เช่น คณิตศาสตร์ ค31101" value={formData.subject} onChange={e => setFormData({...formData, subject: e.target.value})} className="w-full p-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">5. ระดับชั้นที่สอน</label>
            <input type="text" required placeholder="เช่น ม.4/1" value={formData.grade} onChange={e => setFormData({...formData, grade: e.target.value})} className="w-full p-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">6. ห้องที่ใช้สอน</label>
            <input type="text" required placeholder="เช่น 434" value={formData.room} onChange={e => setFormData({...formData, room: e.target.value})} className="w-full p-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
        </div>

        <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">8. วันที่สอนแทน</label>
              <input type="date" required value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} className="p-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white w-full sm:w-auto" />
            </div>
            <button type="button" onClick={handleAddPeriod} className="text-blue-600 font-medium text-sm hover:text-blue-800 flex items-center gap-1 bg-blue-100 px-3 py-1.5 rounded-lg transition">
              <PlusCircle className="w-4 h-4" /> เพิ่มคาบเรียน
            </button>
          </div>

          <label className="block text-sm font-semibold text-gray-700 mb-2">7 & 9. กำหนดคาบและผู้สอนแทน</label>
          <div className="space-y-3">
            {periodSelections.map((ps, idx) => (
              <div key={idx} className="flex gap-2 items-center">
                <select 
                  required 
                  value={ps.period} 
                  onChange={(e) => handlePeriodChange(idx, 'period', e.target.value)}
                  className="p-2.5 border rounded-lg bg-white w-24 sm:w-32 flex-shrink-0"
                >
                  {PERIODS.map(p => <option key={p} value={p}>คาบ {p}</option>)}
                </select>
                <select 
                  required 
                  value={ps.subTeacherId} 
                  onChange={(e) => handlePeriodChange(idx, 'subTeacherId', e.target.value)}
                  className="p-2.5 border rounded-lg bg-white flex-1 min-w-0"
                >
                  <option value="">-- เลือกผู้สอนแทน --</option>
                  {teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                {periodSelections.length > 1 && (
                  <button type="button" onClick={() => handleRemovePeriod(idx)} className="p-2.5 text-red-500 hover:bg-red-50 rounded-lg transition flex-shrink-0">
                    <Trash2 className="w-5 h-5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="pt-6">
          <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition shadow-md text-lg">
            บันทึกข้อมูลจัดสอนแทน
          </button>
        </div>
      </form>
    </div>
  );
}

function TeacherSchedule({ records, teachers, currentUser }) {
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0]);
  const [signingInfo, setSigningInfo] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const getTeacherName = (id) => {
    const t = teachers.find(t => t.id === id);
    return t ? t.name : 'ไม่ทราบชื่อ';
  };

  const setQuickDate = (offsetDays) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    setFilterDate(d.toISOString().split('T')[0]);
  };

  const dailyRecords = useMemo(() => {
    return records.filter(r => {
      const matchDate = r.date === filterDate;
      let matchSearch = true;
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const absentName = getTeacherName(r.absentTeacherId).toLowerCase();
        const subject = (r.subject || '').toLowerCase();
        const grade = (r.grade || '').toLowerCase();
        const room = (r.room || '').toLowerCase();
        const subNames = (r.periods || []).map(p => getTeacherName(p.subTeacherId).toLowerCase()).join(' ');
        matchSearch = absentName.includes(term) || subject.includes(term) || grade.includes(term) || room.includes(term) || subNames.includes(term);
      }
      return matchDate && matchSearch;
    });
  }, [records, filterDate, searchTerm, teachers]);

  const dailyStats = useMemo(() => {
    let totalClasses = dailyRecords.length;
    let totalPeriods = 0;
    let signedPeriods = 0;
    let myTurnPeriods = 0;

    dailyRecords.forEach(r => {
      if (Array.isArray(r.periods)) {
        totalPeriods += r.periods.length;
        r.periods.forEach(p => {
          if (p.signature) signedPeriods++;
          if (p.subTeacherId === currentUser.id) myTurnPeriods++;
        });
      }
    });

    return {
      totalClasses,
      totalPeriods,
      signedPeriods,
      pendingPeriods: totalPeriods - signedPeriods,
      myTurnPeriods
    };
  }, [dailyRecords, currentUser]);

  const handleSaveSignature = async (dataUrl) => {
    if (!signingInfo) return;
    try {
      const { recordId, periodIndex } = signingInfo;
      const recordToUpdate = records.find(r => r.id === recordId);
      if (!recordToUpdate) return;

      const updatedPeriods = [...recordToUpdate.periods];
      updatedPeriods[periodIndex] = {
        ...updatedPeriods[periodIndex],
        signature: dataUrl
      };

      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'substitutes', recordId), {
        periods: updatedPeriods
      });
      
      setSigningInfo(null);
    } catch (err) {
      console.error("Error saving signature:", err);
    }
  };

  return (
    <div className="p-4 sm:p-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 border-b pb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-800">สรุปรายการจัดสอนแทนประจำวัน</h2>
          <p className="text-xs text-gray-500 mt-0.5">ตรวจสอบตารางการจัดสอนแทนรายวัน และลงลายเซ็นรับทราบออนไลน์</p>
        </div>

        {/* Date Selector & Quick Controls */}
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button onClick={() => setQuickDate(0)} className="px-3 py-2 bg-blue-50 text-blue-700 font-semibold rounded-lg text-xs hover:bg-blue-100 transition">วันนี้</button>
          <button onClick={() => setQuickDate(-1)} className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg text-xs hover:bg-gray-200 transition">เมื่อวาน</button>
          <button onClick={() => setQuickDate(1)} className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg text-xs hover:bg-gray-200 transition">พรุ่งนี้</button>
          <input 
            type="date" 
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="p-2 border border-gray-300 rounded-lg outline-none focus:border-blue-500 text-sm font-medium bg-white"
          />
        </div>
      </div>

      {/* Daily Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <div className="bg-gray-50 border p-3 rounded-xl">
          <p className="text-xs text-gray-500">รวมทั้งหมดวันนี้</p>
          <p className="text-lg font-bold text-gray-800">{dailyStats.totalClasses} <span className="text-xs font-normal">รายการ</span></p>
        </div>
        <div className="bg-blue-50 border border-blue-100 p-3 rounded-xl">
          <p className="text-xs text-blue-600">รวมจำนวนคาบ</p>
          <p className="text-lg font-bold text-blue-900">{dailyStats.totalPeriods} <span className="text-xs font-normal">คาบ</span></p>
        </div>
        <div className="bg-emerald-50 border border-emerald-100 p-3 rounded-xl">
          <p className="text-xs text-emerald-600">เซ็นชื่อแล้ว</p>
          <p className="text-lg font-bold text-emerald-900">{dailyStats.signedPeriods} <span className="text-xs font-normal">คาบ</span></p>
        </div>
        <div className="bg-orange-50 border border-orange-100 p-3 rounded-xl">
          <p className="text-xs text-orange-600">คาบสอนของคุณวันนี้</p>
          <p className="text-lg font-bold text-orange-900">{dailyStats.myTurnPeriods} <span className="text-xs font-normal">คาบ</span></p>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative mb-6">
        <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
        <input 
          type="text" 
          placeholder="ค้นหาชื่อครูประจำวิชา, วิชา, หรือผู้สอนแทน..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-xl text-sm outline-none focus:border-blue-500 bg-white"
        />
      </div>

      {/* Daily Table Summary View */}
      {dailyRecords.length === 0 ? (
        <div className="text-center p-12 bg-gray-50 rounded-xl border border-dashed border-gray-300 text-gray-500">
          <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p className="font-semibold text-gray-600">ไม่มีรายการจัดสอนแทนในวันที่เลือก</p>
          <p className="text-xs text-gray-400 mt-1">สามารถเลือกวันที่อื่นจากปุ่มด้านบน หรือกด "บันทึกจัดสอนแทน" เพื่อเพิ่มข้อมูลใหม่</p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-gray-200 rounded-xl shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-blue-800 text-white text-sm">
                <th className="p-3 font-semibold border-r border-blue-700 min-w-[150px]">ชื่อครูประจำวิชา</th>
                <th className="p-3 font-semibold border-r border-blue-700 text-center w-24">คาบเรียน</th>
                <th className="p-3 font-semibold border-r border-blue-700 min-w-[150px]">รหัสวิชา</th>
                <th className="p-3 font-semibold border-r border-blue-700 text-center w-28">ระดับชั้นที่สอน</th>
                <th className="p-3 font-semibold border-r border-blue-700 text-center w-28">ห้องเรียนที่ใช้</th>
                <th className="p-3 font-semibold min-w-[220px]">ผู้สอนแทน / การลงลายเซ็น</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 text-sm bg-white">
              {dailyRecords.map(record => (
                record.periods.map((p, pIdx) => {
                  const isMyTurn = p.subTeacherId === currentUser.id;
                  const isSigned = !!p.signature;

                  return (
                    <tr 
                      key={`${record.id}-${pIdx}`} 
                      className={`hover:bg-blue-50/40 transition ${isMyTurn ? 'bg-amber-50/50' : ''}`}
                    >
                      <td className="p-3 font-semibold text-red-600 border-r border-gray-200 align-middle">
                        {getTeacherName(record.absentTeacherId)}
                      </td>
                      <td className="p-3 text-center border-r border-gray-200 align-middle">
                        <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2.5 py-1 rounded-md">
                          คาบ {p.period}
                        </span>
                      </td>
                      <td className="p-3 font-medium text-gray-800 border-r border-gray-200 align-middle">
                        {record.subject}
                      </td>
                      <td className="p-3 text-center text-gray-700 border-r border-gray-200 align-middle font-medium">
                        {record.grade}
                      </td>
                      <td className="p-3 text-center text-gray-700 border-r border-gray-200 align-middle font-medium">
                        {record.room}
                      </td>
                      <td className="p-3 align-middle">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                          <div>
                            <span className="font-semibold text-gray-800">
                              {getTeacherName(p.subTeacherId)}
                            </span>
                            {isMyTurn && (
                              <span className="ml-1 text-xs text-blue-600 font-bold bg-blue-100 px-1.5 py-0.5 rounded">
                                (คุณ)
                              </span>
                            )}
                          </div>
                          <div>
                            {isSigned ? (
                              <div className="flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200 text-xs font-bold">
                                <CheckCircle className="w-3.5 h-3.5" /> เซ็นแล้ว
                              </div>
                            ) : isMyTurn ? (
                              <button 
                                onClick={() => setSigningInfo({ recordId: record.id, periodIndex: pIdx })}
                                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition flex items-center gap-1 shadow-sm"
                              >
                                <PenTool className="w-3.5 h-3.5" /> เซ็นออนไลน์
                              </button>
                            ) : (
                              <span className="text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded border border-amber-200">
                                รอเซ็นชื่อ
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Signature Modal */}
      <Modal 
        isOpen={!!signingInfo} 
        onClose={() => setSigningInfo(null)} 
        title="ลายเซ็นต์ผู้สอนแทนออนไลน์"
      >
        <div className="mb-4 text-sm text-gray-600 text-center">
          โปรดใช้นิ้วหรือเมาส์เซ็นชื่อลงในกรอบด้านล่าง เพื่อยืนยันการรับทราบการจัดสอนแทน
        </div>
        <SignaturePad 
          onSave={handleSaveSignature} 
          onCancel={() => setSigningInfo(null)} 
        />
      </Modal>
    </div>
  );
}