import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, BookOpen, Video, Briefcase, 
  Key, FileText, LogOut, Users, MessageSquare, BarChart, Award, Menu, X, ChevronDown, ChevronUp
} from 'lucide-react';
import { cn } from '../utils/cn';
import { getFromCloudflare, matchesStudentEmail, isMuniUser } from '../utils/cloudflare';
import { MUNI_STUDENTS, AUTHORIZED_STUDENTS_TRUNCATED as AUTHORIZED_STUDENTS } from '../data/students';

const getInitials = (name: string) => {
  if (!name) return '??';
  const parts = name.trim().split(' ').filter(p => p.length > 0);
  if (parts.length === 0) return '??';
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  if (parts.length === 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (parts[0][0] + parts[1][0] + parts[2][0]).toUpperCase();
};

const DashboardLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const userEmail = (sessionStorage.getItem('loggedInEmail') || localStorage.getItem('loggedInEmail') || '').toLowerCase().trim();
  const profileKey = `anuragLmsProfile_${userEmail}`;
  const [profile, setProfile] = useState<any>(null);

  React.useEffect(() => {
    const loadProfile = async () => {
      const [cloudProfile, cloudStudents, cloudMuniStudents] = await Promise.all([
        getFromCloudflare(profileKey),
        getFromCloudflare('registeredStudents'),
        getFromCloudflare('registeredStudents_muni@geonixa.com')
      ]);

      const safeArray = (arr: any) => Array.isArray(arr) ? arr : [];
      let localStudents: any[] = [];
      try {
        const parsed = JSON.parse(localStorage.getItem('registeredStudents') || '[]');
        if (Array.isArray(parsed)) localStudents = parsed;
      } catch (e) {}

      let localMuniStudents: any[] = [];
      try {
        const parsed = JSON.parse(localStorage.getItem('registeredStudents_muni@geonixa.com') || '[]');
        if (Array.isArray(parsed)) localMuniStudents = parsed;
      } catch (e) {}

      const allStudentsList = [
        ...safeArray(MUNI_STUDENTS), 
        ...safeArray(AUTHORIZED_STUDENTS), 
        ...localStudents, 
        ...localMuniStudents, 
        ...safeArray(cloudStudents), 
        ...safeArray(cloudMuniStudents)
      ];
      const currentStudent = allStudentsList.find(s => matchesStudentEmail(s?.email, userEmail));
      const resolvedName = currentStudent?.name || userEmail.split('@')[0];

      let activeProfile = cloudProfile;
      if (!activeProfile) {
        const saved = localStorage.getItem(profileKey);
        if (saved) activeProfile = JSON.parse(saved);
        else {
          activeProfile = {
            name: resolvedName,
            avatarUrl: ''
          };
        }
      }

      if (activeProfile) {
        if (currentStudent && currentStudent.name && (activeProfile.name === userEmail.split('@')[0] || activeProfile.name === 'Student' || !activeProfile.name || activeProfile.name.toLowerCase() === userEmail.split('@')[0].toLowerCase())) {
          activeProfile.name = currentStudent.name;
        }
        setProfile(activeProfile);
      }
    };
    
    loadProfile();
    window.addEventListener('profileUpdated', loadProfile);
    return () => window.removeEventListener('profileUpdated', loadProfile);
  }, [profileKey, userEmail]);

  React.useEffect(() => {
    // Route Guard: strict access only for logged in users
    const mentorEmails = ['maheshk@geonixa.com', 'jithendravarma.l@gmail.com', 'muni@geonixa.com', 'munichandrar572@gmail.com', 'arun@anurag.edu.in'];
    const facultyEmails = ['munidhoni@72', 'naveence@anurag.edu.in', 'shekarreddyce@anurag.edu.in', 'hodce@anurag.edu.in'];
    if (!userEmail) {
      sessionStorage.removeItem('loggedInEmail');
      localStorage.removeItem('loggedInEmail');
      navigate('/login', { replace: true });
    } else if (mentorEmails.includes(userEmail)) {
      navigate('/mentor-dashboard', { replace: true });
    } else if (facultyEmails.includes(userEmail)) {
      navigate('/faculty-dashboard', { replace: true });
    }
  }, [userEmail, navigate]);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAssessmentsExpanded, setIsAssessmentsExpanded] = useState(false);
  const [isMuniStudent, setIsMuniStudent] = useState(false);

  React.useEffect(() => {
    const checkMuni = async () => {
      const email = (userEmail || '').toLowerCase().trim();
      if (!email) return;
      setIsMuniStudent(isMuniUser(email));
    };
    checkMuni();
  }, [userEmail]);

  // Close mobile menu when route changes
  React.useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const menuItems = [
    { title: 'Overview', icon: <LayoutDashboard size={20} />, path: '/dashboard' },
    { title: 'Course Content', icon: <BookOpen size={20} />, path: '/dashboard/content' },
    { title: 'Classes', icon: <Video size={20} />, path: '/dashboard/classes' },
    { title: 'LMS Access', icon: <Key size={20} />, path: '/dashboard/access' },
    { title: 'Project Batch', icon: <Users size={20} />, path: '/dashboard/project-batch' },
    { title: 'Chat Support', icon: <MessageSquare size={20} />, path: '/dashboard/chat-support' },
    ...(isMuniStudent ? [{ title: 'Graph Exam', icon: <BarChart size={20} />, path: '/dashboard/graph-exam' }] : []),
    { title: 'Assessments', icon: <FileText size={20} />, path: '/dashboard/assessments' },
    { title: 'Exam Reports', icon: <FileText size={20} />, path: '/dashboard/assessments' },
    { title: 'Top Performer', icon: <Award size={20} />, path: '/dashboard/top-performer' },
  ];

  return (
    <div className="flex h-screen bg-[#F8F9FA] flex-col md:flex-row overflow-hidden">
      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between p-4 bg-white border-b border-gray-200 shrink-0 z-40 relative">
        <span className="font-bold text-xl text-primary">Anurag LMS</span>
        <button 
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} 
          className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
        >
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "w-64 bg-white border-r border-gray-200 flex flex-col shrink-0 absolute md:relative z-50 h-full transition-transform duration-300 ease-in-out top-0 left-0",
        isMobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
      )}>
        <div className="h-16 flex items-center px-6 border-b border-gray-200 shrink-0 justify-between">
          <span className="font-bold text-xl text-primary">Anurag LMS</span>
          <button className="md:hidden text-gray-400 hover:text-gray-600" onClick={() => setIsMobileMenuOpen(false)}>
            <X size={20} />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {menuItems.map((item, index) => {
            if (item.title === 'Exam Reports') {
              return (
                <div key={index}>
                  <button
                    onClick={() => setIsAssessmentsExpanded(!isAssessmentsExpanded)}
                    className={cn(
                      "w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                      location.pathname.includes('/assessments') && Boolean(location.search.includes('pattern='))
                        ? "bg-primary/10 text-primary font-semibold" 
                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      {item.icon}
                      {item.title}
                    </div>
                    {isAssessmentsExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                  {isAssessmentsExpanded && (
                    <div className="pl-11 pr-3 py-2 flex flex-col gap-2.5 mt-1 border-l-2 border-primary/20 ml-5">
                      {['weekly Exam Pattern', 'CIE Exam Pattern', 'SEM Exam Pattern', 'Pre Assessment Pattern', 'week1', 'week2', 'week3', 'week4', 'week5', 'week6', 'CIE1', 'week7', 'week8', 'week9', 'week10', 'week11', 'week12', 'CIE2', 'SEM', 'HyperMesh Skill Test 1'].map((subItem, idx) => {
                        const isSkillTest2 = (isMuniStudent || isMuniUser(userEmail)) && subItem === 'week1';
                        const isSkillTest3 = (isMuniStudent || isMuniUser(userEmail)) && subItem === 'week2';
                        const isSkillTest4 = (isMuniStudent || isMuniUser(userEmail)) && subItem === 'week3';
                        const isSkillTest5 = (isMuniStudent || isMuniUser(userEmail)) && subItem === 'week4';
                        const isHyperMesh1 = subItem === 'HyperMesh Skill Test 1';
                        const displayLabel = isSkillTest2 ? 'Skill Test 2' : isSkillTest3 ? 'Skill Test 3' : isSkillTest4 ? 'Skill Test 4' : isSkillTest5 ? 'Skill Test 5' : subItem;
                        const targetPattern = isHyperMesh1 ? 'hypermesh_skill_test_1' : isSkillTest2 ? 'skill_test_2' : isSkillTest3 ? 'skill_test_3' : isSkillTest4 ? 'skill_test_4' : isSkillTest5 ? 'skill_test_5' : subItem;
                        const isSubActive = location.search.includes(encodeURIComponent(targetPattern)) || location.search.includes(targetPattern) || (isSkillTest4 && location.search.includes('week3')) || (isSkillTest5 && location.search.includes('week4'));
                        return (
                          <button 
                            key={idx} 
                            onClick={() => navigate(`/dashboard/assessments?pattern=${encodeURIComponent(targetPattern)}`)}
                            className={cn(
                              "text-left text-sm font-medium cursor-pointer transition-colors",
                              isSubActive ? "text-primary font-bold" : "text-gray-500 hover:text-primary"
                            )}
                          >
                            {displayLabel}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <NavLink
                key={index}
                to={item.path}
                end={item.path === '/dashboard'}
                className={({ isActive }) => {
                  const isCurrentActive = isActive && (item.path !== '/dashboard/assessments' || !location.search.includes('pattern='));
                  return cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                    isCurrentActive 
                      ? "bg-primary/10 text-primary font-semibold" 
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                  );
                }}
              >
                {item.icon}
                {item.title}
              </NavLink>
            );
          })}
        </nav>

        {/* Profile and Signout Widget */}
        <div className="p-4 border-t border-gray-100 shrink-0">
          <div className="border border-gray-200 rounded-xl p-3 flex items-center gap-3 mb-2 bg-white shadow-sm overflow-hidden">
            <div className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center text-white font-bold shrink-0 text-xs sm:text-sm uppercase overflow-hidden">
              {profile?.avatarUrl ? (
                <img src={profile.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                getInitials(profile?.name || userEmail)
              )}
            </div>
            <div className="overflow-hidden min-w-0 flex-1">
              <p className="text-gray-900 text-sm font-bold truncate">{profile?.name || userEmail.split('@')[0]}</p>
              <p className="text-gray-500 text-[11px] truncate leading-tight mt-0.5">{userEmail}</p>
            </div>
          </div>
          
          <button 
            onClick={() => {
              sessionStorage.removeItem('loggedInEmail');
              localStorage.removeItem('loggedInEmail');
              navigate('/login', { replace: true });
            }}
            className="flex items-center justify-between text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-colors w-full text-sm font-bold p-2 rounded-lg"
          >
            <div className="flex items-center gap-2">
              <LogOut size={18} />
              Sign out
            </div>
            <div className="px-1.5 py-0.5 rounded border border-gray-200 text-[10px] text-gray-500 bg-white">
              ⌘Q
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className={cn(
        "flex-1 relative z-0",
        location.pathname.includes('/chat-support') 
          ? "h-full overflow-hidden flex flex-col p-0" 
          : "overflow-y-auto"
      )}>
        {location.pathname.includes('/chat-support') ? (
          <Outlet />
        ) : (
          <div className="max-w-[1200px] mx-auto p-4 md:p-8">
            <Outlet />
          </div>
        )}
      </main>
    </div>
  );
};

export default DashboardLayout;
