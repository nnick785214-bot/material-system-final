'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { LogOut, Upload, Image, Search, BarChart } from 'lucide-react'
import UploadSection from '@/components/UploadSection'
import MaterialLibrary from '@/components/MaterialLibrary'
import SearchByImage from '@/components/SearchByImage'
import Statistics from '@/components/Statistics'

type TabType = 'upload' | 'library' | 'search' | 'stats'

export default function Dashboard() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [userRole, setUserRole] = useState<string>('')
  const [activeTab, setActiveTab] = useState<TabType>('library')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    checkUser()
  }, [])

  async function checkUser() {
    const { data: { session } } = await supabase.auth.getSession()
    
    if (!session) {
      router.push('/login')
      return
    }

    setUser(session.user)

    // 獲取使用者角色
    const { data: roleData } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', session.user.id)
      .single()

    if (roleData) {
      setUserRole(roleData.role)
    }

    setLoading(false)
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  const tabs = [
    { id: 'library' as TabType, name: '素材庫', icon: Image, show: true },
    { id: 'upload' as TabType, name: '上傳素材', icon: Upload, show: ['admin', 'uploader'].includes(userRole) },
    { id: 'search' as TabType, name: '以圖搜圖', icon: Search, show: true },
    { id: 'stats' as TabType, name: '統計資料', icon: BarChart, show: ['admin'].includes(userRole) },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 頂部導航 */}
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900">素材管理系統</h1>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-sm">
                <p className="text-gray-700 font-medium">{user?.email}</p>
                <p className="text-gray-500">
                  {userRole === 'admin' && '管理員'}
                  {userRole === 'uploader' && '上傳者'}
                  {userRole === 'viewer' && '查詢者'}
                </p>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
              >
                <LogOut className="h-4 w-4 mr-2" />
                登出
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* 標籤導航 */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8">
            {tabs.filter(tab => tab.show).map((tab) => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`
                    flex items-center py-4 px-1 border-b-2 font-medium text-sm
                    ${activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }
                  `}
                >
                  <Icon className="h-5 w-5 mr-2" />
                  {tab.name}
                </button>
              )
            })}
          </nav>
        </div>
      </div>

      {/* 主要內容區 */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'library' && <MaterialLibrary userRole={userRole} />}
        {activeTab === 'upload' && <UploadSection />}
        {activeTab === 'search' && <SearchByImage />}
        {activeTab === 'stats' && <Statistics />}
      </main>
    </div>
  )
}
