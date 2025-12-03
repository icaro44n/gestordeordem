import React, { useState, useEffect, useMemo } from 'react';
import ReactDOM from 'react-dom/client';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged,
  signOut
} from 'firebase/auth';
import { 
  getDatabase, 
  ref, 
  set, 
  push, 
  update, 
  remove, 
  onValue, 
  get,
  child
} from 'firebase/database';
import { 
  Plus, 
  Calendar, 
  User, 
  ClipboardList, 
  Wrench, 
  CheckCircle, 
  Trash2,
  Edit2,
  X,
  Search,
  ChevronDown,
  ChevronRight,
  Droplet, 
  Zap,
  Shield,
  Briefcase,
  Users,
  Check,
  Clock,
  LogOut,
  Lock,
  Mail,
  Key,
  Filter,
  XCircle,
  FileUp, 
  HelpCircle
} from 'lucide-react';

// --- CONFIGURAÇÃO REAL DO FIREBASE ---
const firebaseConfig = {
  apiKey: "AIzaSyBBrp0r27bdq0_Giw-OcefyGTgtNny2U_g",
  authDomain: "gfyfy7fy.firebaseapp.com",
  databaseURL: "https://gfyfy7fy-default-rtdb.firebaseio.com",
  projectId: "gfyfy7fy",
  storageBucket: "gfyfy7fy.firebasestorage.app",
  messagingSenderId: "55023990965",
  appId: "1:55023990965:web:227802c9e20ba07f6f26fc",
  measurementId: "G-WK5QQDSC4Y"
};

// Inicialização
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

const APP_ROOT_PATH = 'pcm-heineken-app/public/data'; 

// --- Constantes Globais ---

const COLUMNS = {
  'col-planejado': {
    id: 'col-planejado',
    title: 'Planejado',
    color: 'yellow',
    icon: Calendar,
    description: 'Aguardando execução (Separado por Área)',
    isGrouped: true 
  },
  'col-executado': {
    id: 'col-executado',
    title: 'Executado / Concluído',
    color: 'green',
    icon: CheckCircle,
    description: 'Ordens de Serviço finalizadas.',
    isGrouped: false
  }
};

const CATEGORIES = {
  'Mecanica': { label: 'Mecânica', icon: Wrench, color: 'bg-purple-100 text-purple-800 border-purple-200' },
  'Lubrificacao': { label: 'Lubrificação', icon: Droplet, color: 'bg-amber-100 text-amber-800 border-amber-200' },
  'Eletrica': { label: 'Elétrica', icon: Zap, color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  'Outros': { label: 'Outros', icon: ClipboardList, color: 'bg-gray-100 text-gray-800 border-gray-200' }
};

const PRIORITIES = {
  'Baixa': { label: 'Baixa', color: 'bg-gray-50 text-gray-600 border-gray-200' },
  'Media': { label: 'Média', color: 'bg-blue-50 text-blue-600 border-blue-200' },
  'Alta': { label: 'Alta', color: 'bg-orange-50 text-orange-600 border-orange-200' },
  'Critica': { label: 'Crítica', color: 'bg-red-50 text-red-600 border-red-200' }
};

const COLOR_MAP = {
  red: { border: 'border-red-500', bg: 'bg-red-50', text: 'text-red-700', badge: 'bg-red-100' },
  yellow: { border: 'border-yellow-500', bg: 'bg-yellow-50', text: 'text-yellow-700', badge: 'bg-yellow-100' },
  orange: { border: 'border-orange-500', bg: 'bg-orange-50', text: 'text-orange-700', badge: 'bg-orange-100' },
  blue: { border: 'border-blue-500', bg: 'bg-blue-50', text: 'text-blue-700', badge: 'bg-blue-100' },
  green: { border: 'border-green-500', bg: 'bg-green-50', text: 'text-green-700', badge: 'bg-green-100' },
};

// --- Componentes UI Básicos ---

const Button = ({ children, onClick, variant = 'primary', className = '', ...props }) => {
  const baseStyle = "px-4 py-2 rounded-md font-medium transition-all duration-200 flex items-center gap-2 text-sm";
  const variants = {
    primary: "bg-green-700 hover:bg-green-800 text-white shadow-sm",
    secondary: "bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 shadow-sm",
    danger: "bg-red-50 hover:bg-red-100 text-red-600 border border-red-200",
    ghost: "hover:bg-gray-100 text-gray-600"
  };

  return (
    <button 
      onClick={onClick} 
      className={`${baseStyle} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

// --- Modal de Importação em Massa ---
const ImportModal = ({ isOpen, onClose, onImport }) => {
  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  if (!isOpen) return null;

  const handleProcess = () => {
    setIsProcessing(true);
    // Processa texto tabulado (Excel) ou CSV
    const rows = inputText.trim().split('\n');
    const parsedData = rows.map(row => {
      // Tenta separar por TAB (Excel padrão) ou ponto e vírgula
      let cols = row.split('\t');
      if (cols.length < 2) cols = row.split(';'); // Fallback para CSV comum
      
      // Esperado: OS | Descrição | Prioridade | Categoria | Login Técnico
      return {
        osNumber: cols[0]?.trim() || 'S/N',
        description: cols[1]?.trim() || 'Importado via planilha',
        priority: cols[2]?.trim() || 'Media',
        category: cols[3]?.trim() || 'Mecanica',
        techLogin: cols[4]?.trim() || '' // Chave para direcionamento automático
      };
    });

    onImport(parsedData);
    setIsProcessing(false);
    setInputText('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="px-6 py-4 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <FileUp className="text-green-700" />
            <h2 className="text-lg font-bold text-gray-800">Importação em Massa</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <div className="p-6 space-y-4">
          <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 text-sm text-blue-800">
            <h4 className="font-bold mb-2 flex items-center gap-2"><HelpCircle size={16}/> Como Funciona:</h4>
            <p className="mb-2">Copie as células do seu Excel e cole abaixo. O sistema irá criar as ordens automaticamente.</p>
            <p className="font-mono text-xs bg-white p-2 border rounded border-blue-200">
              Ordem das Colunas:<br/>
              <strong>Nº OS</strong> | <strong>Descrição</strong> | <strong>Prioridade</strong> | <strong>Categoria</strong> | <strong>Email do Técnico</strong>
            </p>
            <p className="mt-2 text-xs">Exemplo: <i>102030 | Troca de Rolamento | Alta | Mecanica | joao.silva@heineken.com</i></p>
          </div>

          <textarea
            className="w-full h-64 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:outline-none font-mono text-xs"
            placeholder={`Cole aqui os dados do Excel...\n\n1001\tManutenção Preventiva\tMedia\tMecanica\tjoao.silva@heineken.com\n1002\tAjuste de Sensor\tAlta\tEletrica\tmaria.santos@heineken.com`}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={onClose}>Cancelar</Button>
            <Button variant="primary" onClick={handleProcess} disabled={!inputText.trim() || isProcessing}>
              {isProcessing ? 'Processando...' : 'Importar Ordens'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- Tela de Cadastro / Login ---
const LoginScreen = ({ onJoin, onLogin, isProcessing }) => {
  const [isRegistering, setIsRegistering] = useState(false); 
  const [name, setName] = useState('');
  const [email, setEmail] = useState(''); 
  const [password, setPassword] = useState(''); 
  const [role, setRole] = useState('Tecnico'); 
  const [adminCode, setAdminCode] = useState(''); 
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const handleRegisterSubmit = (e) => {
    e.preventDefault();
    if (name.trim() && email.trim() && password.trim()) {
      onJoin(name, email, password, role, adminCode);
    }
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    if (loginEmail.trim() && loginPassword.trim()) {
      onLogin(loginEmail, loginPassword);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900 px-4 bg-[url('https://images.unsplash.com/photo-1571505330349-2e11bd613e5d?auto=format&fit=crop&q=80')] bg-cover bg-center bg-no-repeat bg-blend-overlay bg-gray-900/80">
      <div className="bg-white p-8 rounded-xl shadow-2xl max-w-md w-full animate-in fade-in zoom-in duration-300 backdrop-blur-sm">
        <div className="text-center mb-6">
          <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4 shadow-inner">
            <ClipboardList className="w-8 h-8 text-green-700" />
          </div>
          <h1 className="text-2xl font-bold text-gray-800">PCM Heineken</h1>
          <p className="text-gray-500 text-sm mt-1">Gestão Inteligente de Ordens</p>
        </div>

        <div className="flex border-b border-gray-200 mb-6">
          <button
            onClick={() => setIsRegistering(false)}
            className={`flex-1 py-2 text-sm font-medium transition-colors border-b-2 ${!isRegistering ? 'border-green-600 text-green-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            Entrar
          </button>
          <button
            onClick={() => setIsRegistering(true)}
            className={`flex-1 py-2 text-sm font-medium transition-colors border-b-2 ${isRegistering ? 'border-green-600 text-green-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            Criar Conta
          </button>
        </div>

        {isRegistering ? (
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Nome Completo</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  required
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:outline-none"
                  placeholder="Seu nome"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="email"
                  required
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:outline-none"
                  placeholder="seu.email@heineken.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value.toLowerCase())}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Senha</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="password"
                  required
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:outline-none"
                  placeholder="******"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Cargo</label>
              <div className="grid grid-cols-2 gap-3 mb-2">
                <button
                  type="button"
                  onClick={() => setRole('Tecnico')}
                  className={`p-3 rounded-lg border flex flex-col items-center justify-center gap-2 transition-all ${role === 'Tecnico' ? 'border-green-500 bg-green-50 text-green-700 ring-1 ring-green-500' : 'border-gray-200 hover:bg-gray-50'}`}
                >
                  <Briefcase size={20} />
                  <span className="text-sm font-medium">Técnico</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('Admin')}
                  className={`p-3 rounded-lg border flex flex-col items-center justify-center gap-2 transition-all ${role === 'Admin' ? 'border-green-500 bg-green-50 text-green-700 ring-1 ring-green-500' : 'border-gray-200 hover:bg-gray-50'}`}
                >
                  <Shield size={20} />
                  <span className="text-sm font-medium">Gestor</span>
                </button>
              </div>
              
              {role === 'Admin' && (
                <div className="mt-2 animate-in fade-in slide-in-from-top-1">
                   <input
                      type="password"
                      className="w-full px-3 py-2 bg-yellow-50 border border-yellow-200 rounded-lg text-xs placeholder-gray-400 focus:outline-none"
                      placeholder="Código Admin (Opcional - pular aprovação)"
                      value={adminCode}
                      onChange={(e) => setAdminCode(e.target.value)}
                    />
                </div>
              )}
            </div>

            <Button variant="primary" type="submit" className="w-full justify-center mt-4 py-3" disabled={isProcessing}>
              {isProcessing ? 'Criando...' : 'Cadastrar'}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
             <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="email"
                  required
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:outline-none"
                  placeholder="seu.email@heineken.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value.toLowerCase())}
                />
              </div>
            </div>
            
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Senha</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="password"
                  required
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:outline-none"
                  placeholder="******"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                />
              </div>
            </div>
            
            <Button variant="primary" type="submit" className="w-full justify-center mt-6 py-3" disabled={isProcessing}>
              {isProcessing ? 'Verificando...' : 'Entrar'}
            </Button>
            <div className="text-center mt-4">
              <button type="button" onClick={() => setIsRegistering(true)} className="text-xs text-green-600 hover:underline">
                Não possui conta? Cadastre-se
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

// --- Tela de Pendência ---
const PendingScreen = ({ onLogout }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-50 px-4">
      <div className="bg-white p-8 rounded-xl shadow-lg max-w-md w-full text-center relative">
        <button 
          onClick={onLogout}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
          title="Sair / Voltar"
        >
          <LogOut size={20} />
        </button>
        <div className="mx-auto w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mb-4">
          <Clock className="w-8 h-8 text-yellow-600" />
        </div>
        <h2 className="text-xl font-bold text-gray-800 mb-2">Aguardando Aprovação</h2>
        <p className="text-gray-600 mb-6">
          Seu cadastro foi realizado. Para segurança do sistema, um gestor precisa ativar sua conta.
        </p>
        <div className="bg-yellow-50 text-yellow-800 text-sm p-3 rounded-md border border-yellow-200">
          Status: <strong>Pendente</strong>
        </div>
      </div>
    </div>
  );
};

// --- Modal de Gerenciamento de Usuários (Admin) ---
const UserManagementModal = ({ isOpen, onClose, users, onApprove, onReject }) => {
  if (!isOpen) return null;

  const pendingUsers = users.filter(u => u.status === 'pending');
  const activeUsers = users.filter(u => u.status === 'active');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-200 flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Users className="text-green-700" />
            <h2 className="text-lg font-bold text-gray-800">Gerenciar Usuários</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto">
          {/* Seção de Pendentes */}
          <div className="mb-8">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-yellow-500"></span>
              Solicitações Pendentes ({pendingUsers.length})
            </h3>
            
            {pendingUsers.length === 0 ? (
              <p className="text-sm text-gray-400 italic bg-gray-50 p-4 rounded-lg text-center">Nenhuma solicitação pendente.</p>
            ) : (
              <div className="space-y-3">
                {pendingUsers.map(user => (
                  <div key={user.uid} className="flex items-center justify-between p-4 bg-white border border-yellow-200 rounded-lg shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                        <User size={20} className="text-gray-500" />
                      </div>
                      <div>
                        <p className="font-bold text-gray-800">{user.displayName}</p>
                        <div className="flex gap-2 text-xs text-gray-500">
                          <span className="font-mono bg-gray-50 px-1">{user.email}</span>
                          <span>•</span>
                          <span className="bg-gray-100 px-2 rounded text-gray-600">{user.role}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => onReject(user.uid)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-md transition-colors text-sm font-medium"
                      >
                        Rejeitar
                      </button>
                      <button 
                        onClick={() => onApprove(user.uid)}
                        className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md text-sm font-medium shadow-sm flex items-center gap-1"
                      >
                        <Check size={16} /> Aprovar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Seção de Ativos */}
          <div>
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500"></span>
              Usuários Ativos ({activeUsers.length})
            </h3>
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-500 font-medium text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Nome / Email</th>
                    <th className="px-4 py-3">Cargo</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {activeUsers.map(user => (
                    <tr key={user.uid}>
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-800">{user.displayName}</div>
                        <div className="text-xs text-gray-500 font-mono">{user.email}</div>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{user.role}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                          Ativo
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button 
                          onClick={() => onReject(user.uid)} 
                          className="text-red-500 hover:text-red-700 text-xs font-medium"
                          title="Remover acesso"
                        >
                          Remover
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- Componente TaskCard ---
const TaskCard = ({ task, onEdit, onDelete, isReadOnly }) => {
  const handleDragStart = (e) => {
    if (isReadOnly) {
      e.preventDefault();
      return;
    }
    e.dataTransfer.setData("taskId", task.id);
    e.dataTransfer.effectAllowed = "move";
    e.target.classList.add('opacity-50');
  };

  const handleDragEnd = (e) => {
    e.target.classList.remove('opacity-50');
  };

  const CategoryIcon = CATEGORIES[task.category]?.icon || ClipboardList;

  return (
    <div
      draggable={!isReadOnly}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      className={`bg-white p-3 rounded-lg shadow-sm border border-gray-200 transition-all group relative mb-2 ${!isReadOnly ? 'hover:shadow-md cursor-grab active:cursor-grabbing' : 'cursor-default opacity-80 bg-gray-50'}`}
    >
      <div className="flex justify-between items-start mb-2">
        <div className="flex gap-1 flex-wrap">
           <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${PRIORITIES[task.priority]?.color || 'bg-gray-100'}`}>
            {PRIORITIES[task.priority]?.label || task.priority}
          </span>
          <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium flex items-center gap-1 ${CATEGORIES[task.category]?.color || 'bg-gray-100'}`}>
            <CategoryIcon size={10} />
            {CATEGORIES[task.category]?.label || task.category}
          </span>
        </div>
        
        {!isReadOnly && (
          <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 absolute top-2 right-2 bg-white/90 backdrop-blur-sm rounded shadow-sm z-10">
            <button onClick={() => onEdit(task)} className="p-1 hover:bg-gray-100 rounded text-gray-500 hover:text-blue-600">
              <Edit2 size={14} />
            </button>
            <button onClick={() => onDelete(task.id)} className="p-1 hover:bg-gray-100 rounded text-gray-500 hover:text-red-600">
              <Trash2 size={14} />
            </button>
          </div>
        )}
      </div>
      
      <div className="flex justify-between items-center mb-1">
        <h4 className="font-bold text-gray-800 text-sm">OS #{task.osNumber}</h4>
      </div>
      <p className="text-gray-600 text-xs mb-3 line-clamp-2 leading-relaxed">{task.description}</p>
      
      <div className="flex items-center justify-between text-[11px] text-gray-500 mt-2 border-t pt-2">
        <div className="flex items-center gap-1 overflow-hidden max-w-[60%]">
          <User size={10} className="shrink-0" />
          <span className={`truncate font-medium ${task.assigneeName ? 'text-gray-700' : 'text-gray-400 italic'}`} title={task.assigneeName}>
            {task.assigneeName || 'Não atribuído'}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Calendar size={10} />
          <span>{task.dueDate ? new Date(task.dueDate).toLocaleDateString('pt-BR', {day: '2-digit', month: '2-digit'}) : '-'}</span>
        </div>
      </div>
    </div>
  );
};

// --- Grupo Expansível (Accordion) ---
const TaskGroup = ({ title, count, icon: Icon, colorClass, children, defaultOpen = true }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="mb-3 border border-gray-200 rounded-lg bg-white overflow-hidden shadow-sm">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between p-2 text-sm font-semibold transition-colors hover:bg-gray-50 ${isOpen ? 'border-b border-gray-100' : ''}`}
      >
        <div className="flex items-center gap-2">
          {isOpen ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />}
          <div className={`p-1 rounded ${colorClass.bg}`}>
            <Icon size={14} className={colorClass.text} />
          </div>
          <span className="text-gray-700">{title}</span>
        </div>
        <span className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full font-medium">{count}</span>
      </button>
      
      {isOpen && (
        <div className="p-2 bg-gray-50/50 min-h-[60px]">
          {children}
        </div>
      )}
    </div>
  );
};

// --- Modal de Tarefa ---
const TaskModal = ({ isOpen, onClose, onSave, initialData, availableUsers }) => {
  const [formData, setFormData] = useState({
    osNumber: '',
    description: '',
    priority: 'Media',
    category: 'Mecanica',
    assigneeId: '',
    assigneeName: '',
    dueDate: '',
    column: 'col-planejado'
  });

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
    } else {
      setFormData({
        osNumber: '',
        description: '',
        priority: 'Media',
        category: 'Mecanica',
        assigneeId: '',
        assigneeName: '',
        dueDate: '',
        column: 'col-planejado'
      });
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  const handleAssigneeChange = (e) => {
    const selectedId = e.target.value;
    if (selectedId === "") {
      setFormData({...formData, assigneeId: "", assigneeName: ""});
    } else {
      const user = availableUsers.find(u => u.uid === selectedId);
      setFormData({
        ...formData, 
        assigneeId: selectedId, 
        assigneeName: user ? user.displayName : 'Desconhecido'
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="px-6 py-4 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
          <h2 className="text-lg font-bold text-gray-800">
            {initialData ? 'Editar Ordem de Serviço' : 'Nova Ordem de Serviço'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Número da OS</label>
              <input
                required
                type="text"
                placeholder="Ex: 12345"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                value={formData.osNumber}
                onChange={(e) => setFormData({...formData, osNumber: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Área / Categoria</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
                value={formData.category}
                onChange={(e) => setFormData({...formData, category: e.target.value})}
              >
                {Object.entries(CATEGORIES).map(([key, val]) => (
                  <option key={key} value={key}>{val.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
            <textarea
              required
              rows="3"
              placeholder="Descreva o serviço a ser realizado..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Prioridade</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                value={formData.priority}
                onChange={(e) => setFormData({...formData, priority: e.target.value})}
              >
                {Object.keys(PRIORITIES).map(p => (
                  <option key={p} value={p}>{PRIORITIES[p].label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Data Limite</label>
              <input
                type="date"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                value={formData.dueDate}
                onChange={(e) => setFormData({...formData, dueDate: e.target.value})}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Atribuir a (Usuário)</label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
              value={formData.assigneeId || ""}
              onChange={handleAssigneeChange}
            >
              <option value="">Não atribuído</option>
              {availableUsers
                .filter(u => u.status === 'active')
                .map((user) => (
                <option key={user.uid} value={user.uid}>
                  {user.displayName} ({user.role})
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 mt-2">
            <Button variant="secondary" onClick={onClose} type="button">Cancelar</Button>
            <Button variant="primary" type="submit">Salvar OS</Button>
          </div>
        </form>
      </div>
    </div>
  );
};

// --- Componente Principal ---
export default function App() {
  const [user, setUser] = useState(null); 
  const [userProfile, setUserProfile] = useState(null); 
  
  const [tasks, setTasks] = useState([]);
  const [profiles, setProfiles] = useState([]); 
  
  const [loading, setLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false); 
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isUsersModalOpen, setIsUsersModalOpen] = useState(false); 
  const [editingTask, setEditingTask] = useState(null);
  
  // Filtros Avançados
  const [filterText, setFilterText] = useState('');
  const [filterPriority, setFilterPriority] = useState('Todas');
  const [filterCategory, setFilterCategory] = useState('Todas');

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) {
        setLoading(false); 
      }
    });
  }, []);

  // 2. Carregar Perfil
  useEffect(() => {
    if (!user) {
        setUserProfile(null);
        return;
    }
    
    setLoading(true);
    const userRef = ref(db, `${APP_ROOT_PATH}/users/${user.uid}`);

    const unsubscribe = onValue(userRef, (snapshot) => {
      if (snapshot.exists()) {
        setUserProfile(snapshot.val());
      } else {
        setUserProfile(null); 
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  // 3. Dados (Tarefas e Usuários)
  useEffect(() => {
    if (!user || !userProfile) return;

    if (userProfile.status === 'active') {
        const tasksRef = ref(db, `${APP_ROOT_PATH}/tasks`);
        const unsubTasks = onValue(tasksRef, (snapshot) => {
          const data = snapshot.val() || {};
          const loadedTasks = Object.entries(data).map(([key, value]) => ({ 
            id: key, 
            ...value 
          }));
          setTasks(loadedTasks);
        });

        const usersRef = ref(db, `${APP_ROOT_PATH}/users`);
        const unsubUsers = onValue(usersRef, (snapshot) => {
          const data = snapshot.val() || {};
          const loadedProfiles = Object.entries(data).map(([key, value]) => ({ 
            uid: key, 
            ...value 
          }));
          setProfiles(loadedProfiles);
        });

        return () => {
          unsubTasks();
          unsubUsers();
        };
    }
  }, [user, userProfile]);

  const handleLogout = async () => {
    if (window.confirm("Deseja realmente sair?")) {
        await signOut(auth);
        setUserProfile(null);
        setUser(null);
    }
  };

  // --- LOGIN POR EMAIL E SENHA (COM CORREÇÃO DE SESSÃO) ---
  const handleLogin = async (email, password) => {
    setIsProcessing(true);
    try {
      const authResult = await signInAnonymously(auth);
      
      const usersRef = ref(db, `${APP_ROOT_PATH}/users`);
      const snapshot = await get(usersRef);
      
      let foundUser = null;
      if (snapshot.exists()) {
        const usersData = snapshot.val();
        Object.values(usersData).forEach(u => {
           if (u.email === email && u.password === password) {
             foundUser = u;
           }
        });
      }

      if (foundUser) {
        // MIGRAR DADOS SE UID MUDOU
        const oldUid = foundUser.uid;
        const newUid = authResult.user.uid;
        
        if (oldUid !== newUid) {
             await set(ref(db, `${APP_ROOT_PATH}/users/${newUid}`), {
                 ...foundUser,
                 uid: newUid 
             });
             
             // TRANSFOGE TAREFAS PARA O NOVO ID
             const tasksRef = ref(db, `${APP_ROOT_PATH}/tasks`);
             const tasksSnap = await get(tasksRef);
             if (tasksSnap.exists()) {
                 const updates = {};
                 const tasksData = tasksSnap.val();
                 Object.entries(tasksData).forEach(([taskId, task]) => {
                     if (task.assigneeId === oldUid) {
                         updates[`${APP_ROOT_PATH}/tasks/${taskId}/assigneeId`] = newUid;
                     }
                 });
                 if (Object.keys(updates).length > 0) {
                     await update(ref(db), updates);
                 }
             }

             try {
                await remove(ref(db, `${APP_ROOT_PATH}/users/${oldUid}`));
             } catch (e) {
                console.warn("Sem permissão para remover antigo, OK.");
             }
        }
      } else {
        alert("Email ou senha incorretos.");
        await signOut(auth); 
      }

    } catch (error) {
      console.error("Login error", error);
      alert("Erro ao entrar.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleJoin = async (name, email, password, role, adminCode) => {
    setIsProcessing(true);
    try {
      let user = auth.currentUser;
      if (!user) {
         const result = await signInAnonymously(auth);
         user = result.user;
      }

      const usersRef = ref(db, `${APP_ROOT_PATH}/users`);
      const snapshot = await get(usersRef);
      let emailExists = false;
      let hasActiveAdmin = false; 

      if (snapshot.exists()) {
        const usersData = snapshot.val();
        Object.values(usersData).forEach(u => {
           if (u.email === email) emailExists = true;
           if (u.role === 'Admin' && u.status === 'active') {
             hasActiveAdmin = true;
           }
        });
      }

      if (emailExists) {
        alert("Este email já está cadastrado.");
        setIsProcessing(false);
        return;
      }

      let initialStatus = 'pending';
      let initialRole = role;

      if (!hasActiveAdmin || (role === 'Admin' && adminCode === 'admin123')) {
        initialStatus = 'active';
        initialRole = 'Admin';
      }

      const newUserRef = ref(db, `${APP_ROOT_PATH}/users/${user.uid}`);
      await set(newUserRef, {
        displayName: name,
        email: email,
        password: password, 
        role: initialRole,
        status: initialStatus,
        uid: user.uid,
        joinedAt: Date.now()
      });

    } catch (e) {
      console.error("Error creating profile:", e);
      alert("Erro ao criar conta: " + e.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleApproveUser = async (targetUid) => {
    try {
      const targetRef = ref(db, `${APP_ROOT_PATH}/users/${targetUid}`);
      await update(targetRef, {
        status: 'active'
      });
    } catch(e) { console.error("Error approving:", e); }
  };

  const handleRejectUser = async (targetUid) => {
    if(!window.confirm("Remover usuário?")) return;
    try {
      const targetRef = ref(db, `${APP_ROOT_PATH}/users/${targetUid}`);
      await remove(targetRef);
    } catch(e) { console.error("Error rejecting:", e); }
  };

  const handleSaveTask = async (taskData) => {
    if (!user) return;
    try {
      let assigneeName = '';
      if (taskData.assigneeId) {
          const assignee = profiles.find(p => p.uid === taskData.assigneeId);
          assigneeName = assignee ? assignee.displayName : 'Desconhecido';
      }

      const dataToSave = {
          ...taskData,
          assigneeName 
      };

      if (editingTask) {
        const taskRef = ref(db, `${APP_ROOT_PATH}/tasks/${editingTask.id}`);
        await update(taskRef, {
          ...dataToSave,
          updatedAt: Date.now()
        });
      } else {
        const tasksRef = ref(db, `${APP_ROOT_PATH}/tasks`);
        const newTaskRef = push(tasksRef);
        await set(newTaskRef, {
          ...dataToSave,
          createdAt: Date.now(),
          createdBy: user.uid
        });
      }
      setIsModalOpen(false);
      setEditingTask(null);
    } catch (error) {
      console.error("Error saving task:", error);
    }
  };

  // --- IMPORTAÇÃO EM MASSA (BULK IMPORT) ---
  const handleImportTasks = async (parsedData) => {
    if (!user) return;
    
    // Tenta mapear o login do técnico para um UID existente
    const tasksToCreate = parsedData.map(item => {
      // Busca usuário pelo email (login) informado na planilha
      const foundUser = profiles.find(p => 
        (p.email && p.email.toLowerCase() === item.techLogin.toLowerCase()) ||
        (p.displayName && p.displayName.toLowerCase() === item.techLogin.toLowerCase())
      );

      return {
        osNumber: item.osNumber,
        description: item.description,
        priority: item.priority || 'Media',
        category: item.category || 'Mecanica',
        assigneeId: foundUser ? foundUser.uid : '',
        assigneeName: foundUser ? foundUser.displayName : 'Não atribuído',
        column: 'col-planejado',
        createdAt: Date.now(),
        createdBy: user.uid
      };
    });

    // Salva no Firebase
    try {
      const updates = {};
      tasksToCreate.forEach(task => {
        const newKey = push(ref(db, `${APP_ROOT_PATH}/tasks`)).key;
        updates[`${APP_ROOT_PATH}/tasks/${newKey}`] = task;
      });
      
      await update(ref(db), updates);
      setIsImportModalOpen(false);
      alert(`${tasksToCreate.length} ordens importadas com sucesso!`);
    } catch (error) {
      console.error("Erro na importação:", error);
      alert("Erro ao importar dados.");
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!user || !window.confirm("Excluir esta OS?")) return;
    try {
      const taskRef = ref(db, `${APP_ROOT_PATH}/tasks/${taskId}`);
      await remove(taskRef);
    } catch (error) {
      console.error("Error deleting:", error);
    }
  };

  const handleDrop = async (e, targetColumnId) => {
    e.preventDefault();
    const dropTarget = e.currentTarget; // Captura referência imediatamente para evitar erro de null

    if (!userProfile || userProfile.status !== 'active') return;

    const taskId = e.dataTransfer.getData("taskId");
    const task = tasks.find(t => t.id === taskId);
    
    if (task && task.column !== targetColumnId) {
      try {
        const taskRef = ref(db, `${APP_ROOT_PATH}/tasks/${taskId}`);
        await update(taskRef, { 
          column: targetColumnId,
          movedAt: Date.now()
        });
      } catch (error) {
        console.error("Error moving:", error);
      }
    }
    dropTarget.classList.remove('bg-gray-100');
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.currentTarget.classList.add('bg-gray-100');
  };
  
  const handleDragLeave = (e) => {
    e.currentTarget.classList.remove('bg-gray-100');
  };

  const isUserAdmin = userProfile?.role === 'Admin';
  const pendingCount = profiles.filter(u => u.status === 'pending').length;

  const visibleTasks = useMemo(() => {
    if (!userProfile || userProfile.status !== 'active') return [];

    let filtered = tasks;

    if (!isUserAdmin) {
      filtered = filtered.filter(t => t.assigneeId === user.uid);
    }

    if (filterText) {
      const text = filterText.toLowerCase();
      filtered = filtered.filter(task => 
        task.osNumber.toLowerCase().includes(text) ||
        task.description.toLowerCase().includes(text) ||
        (task.assigneeName && task.assigneeName.toLowerCase().includes(text)) ||
        (task.category && task.category.toLowerCase().includes(text))
      );
    }

    if (filterPriority !== 'Todas') {
        filtered = filtered.filter(task => task.priority === filterPriority);
    }

    if (filterCategory !== 'Todas') {
        filtered = filtered.filter(task => task.category === filterCategory);
    }
    
    return filtered.sort((a, b) => {
      const prioOrder = { 'Critica': 0, 'Alta': 1, 'Media': 2, 'Baixa': 3 };
      if (prioOrder[a.priority] !== prioOrder[b.priority]) {
        return prioOrder[a.priority] - prioOrder[b.priority];
      }
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  }, [tasks, filterText, filterPriority, filterCategory, userProfile, isUserAdmin, user]);

  const renderColumnContent = (column, columnTasks) => {
    if (!column.isGrouped) {
      return (
        <>
          {columnTasks.map(task => (
            <TaskCard 
              key={task.id} 
              task={task} 
              onEdit={(t) => { setEditingTask(t); setIsModalOpen(true); }}
              onDelete={handleDeleteTask}
              isReadOnly={!isUserAdmin && task.assigneeId !== user?.uid} 
            />
          ))}
          {columnTasks.length === 0 && (
            <div className="h-24 flex items-center justify-center border-2 border-dashed border-gray-200 rounded-lg text-gray-400 text-sm italic">
              Sem ordens aqui
            </div>
          )}
        </>
      );
    }

    const groups = ['Mecanica', 'Lubrificacao', 'Eletrica', 'Outros'];
    
    return groups.map(groupKey => {
      const groupTasks = columnTasks.filter(t => (t.category || 'Mecanica') === groupKey);
      if (!isUserAdmin && groupTasks.length === 0) return null;
      
      const shouldShow = isUserAdmin || groupTasks.length > 0;
      if (!shouldShow) return null;

      const catConfig = CATEGORIES[groupKey];
      const colorStyle = {
        bg: catConfig.color.split(' ')[0],
        text: catConfig.color.split(' ')[1]
      };

      return (
        <TaskGroup 
          key={groupKey} 
          title={catConfig.label} 
          count={groupTasks.length} 
          icon={catConfig.icon}
          colorClass={colorStyle}
          defaultOpen={true}
        >
          {groupTasks.length > 0 ? (
            groupTasks.map(task => (
              <TaskCard 
                key={task.id} 
                task={task} 
                onEdit={(t) => { setEditingTask(t); setIsModalOpen(true); }}
                onDelete={handleDeleteTask}
                isReadOnly={!isUserAdmin && task.assigneeId !== user?.uid}
              />
            ))
          ) : (
            <div className="text-xs text-gray-400 italic text-center py-2">Vazio</div>
          )}
        </TaskGroup>
      );
    });
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-700"></div>
      </div>
    );
  }

  if (!userProfile) {
    return <LoginScreen onJoin={handleJoin} onLogin={handleLogin} isProcessing={isProcessing} />;
  }

  if (userProfile.status === 'pending') {
    return <PendingScreen onLogout={handleLogout} />;
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50 font-sans text-gray-900">
      <header className="bg-green-700 text-white shadow-lg z-10 shrink-0">
        <div className="max-w-[1920px] mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white/10 p-2 rounded-lg">
              <ClipboardList className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">PCM Heineken</h1>
              <div className="flex items-center gap-2">
                <p className="text-xs text-green-100 font-medium opacity-80">Olá, {userProfile.displayName}</p>
                <span className={`text-[10px] px-1.5 rounded uppercase font-bold tracking-wider ${userProfile.role === 'Admin' ? 'bg-yellow-400 text-yellow-900' : 'bg-green-900 text-green-100'}`}>
                  {userProfile.role}
                </span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {isUserAdmin && (
              <button 
                onClick={() => setIsUsersModalOpen(true)}
                className="relative p-2 bg-green-800 hover:bg-green-600 rounded-full transition-colors group"
                title="Gerenciar Usuários"
              >
                <Users size={20} className="text-white" />
                {pendingCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] w-4 h-4 flex items-center justify-center rounded-full font-bold border-2 border-green-700">
                    {pendingCount}
                  </span>
                )}
              </button>
            )}
            
            <button
                onClick={handleLogout}
                className="p-2 bg-green-800 hover:bg-green-600 text-white rounded-full transition-colors"
                title="Sair do Sistema"
            >
                <LogOut size={20} />
            </button>
            
            {isUserAdmin && (
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => setIsImportModalOpen(true)} className="!text-green-800 !bg-white hover:!bg-gray-100 border-none shadow-md">
                  <FileUp size={18} />
                  <span className="hidden sm:inline">Importar</span>
                </Button>
                <Button variant="secondary" onClick={() => { setEditingTask(null); setIsModalOpen(true); }} className="!text-green-800 !bg-white hover:!bg-gray-100 border-none shadow-md">
                  <Plus size={18} />
                  <span className="hidden sm:inline">Nova OS</span>
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* --- BARRA DE FILTROS AVANÇADOS --- */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex items-center gap-2 w-full md:w-auto">
              <Filter size={16} className="text-gray-400" />
              <span className="text-sm font-semibold text-gray-600 mr-2">Filtros:</span>
              
              <select 
                className="text-sm border-gray-300 border rounded-md px-2 py-1.5 focus:ring-green-500 focus:border-green-500 bg-gray-50"
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
              >
                <option value="Todas">Todas Prioridades</option>
                {Object.keys(PRIORITIES).map(p => <option key={p} value={p}>{PRIORITIES[p].label}</option>)}
              </select>

              <select 
                className="text-sm border-gray-300 border rounded-md px-2 py-1.5 focus:ring-green-500 focus:border-green-500 bg-gray-50"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
              >
                <option value="Todas">Todas Categorias</option>
                {Object.entries(CATEGORIES).map(([key, val]) => <option key={key} value={key}>{val.label}</option>)}
              </select>

              {(filterPriority !== 'Todas' || filterCategory !== 'Todas' || filterText) && (
                <button 
                  onClick={() => { setFilterPriority('Todas'); setFilterCategory('Todas'); setFilterText(''); }}
                  className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1 ml-2"
                >
                  <XCircle size={14} /> Limpar
                </button>
              )}
          </div>

          <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar por OS, Técnico..."
                className="pl-9 pr-4 py-1.5 w-full border border-gray-300 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
              />
          </div>
      </div>

      <main className="flex-1 overflow-x-auto overflow-y-hidden p-4">
        <div className="h-full flex gap-4 min-w-[800px] max-w-[1920px] mx-auto">
          {Object.values(COLUMNS).map((column) => {
            const ColumnIcon = column.icon;
            const columnTasks = visibleTasks.filter(t => t.column === column.id);
            const style = COLOR_MAP[column.color];

            return (
              <div 
                key={column.id}
                className="flex-1 flex flex-col min-w-[320px] h-full"
              >
                <div className={`flex flex-col gap-1 p-3 rounded-t-lg border-t-4 bg-white shadow-sm mb-2 ${style.border}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ColumnIcon size={18} className={style.text} />
                      <h3 className="font-bold text-gray-800">{column.title}</h3>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${style.badge} ${style.text}`}>
                      {columnTasks.length}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 font-light">{column.description}</p>
                </div>

                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, column.id)}
                  className={`flex-1 rounded-b-lg p-2 overflow-y-auto transition-colors border-l border-r border-b border-gray-200/50 ${column.isGrouped ? 'bg-gray-100/30' : 'bg-gray-100/50 space-y-3'}`}
                >
                  {renderColumnContent(column, columnTasks)}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <TaskModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSave={handleSaveTask}
        initialData={editingTask}
        availableUsers={profiles}
      />

      <ImportModal 
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={handleImportTasks}
      />

      <UserManagementModal 
        isOpen={isUsersModalOpen}
        onClose={() => setIsUsersModalOpen(false)}
        users={profiles}
        onApprove={handleApproveUser}
        onReject={handleRejectUser}
      />
    </div>
  );
}