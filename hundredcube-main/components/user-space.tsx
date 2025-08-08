"use client"

"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Navigation } from "@/components/navigation"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Upload, ExternalLink, ImageIcon, Type } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import Image from "next/image"
import type { User, UserPlanDetails } from "@/lib/types"
import { createCube, uploadCubeImage } from "@/lib/cube-service"
import { cubeApi } from "@/lib/api"
import { loadUser } from "@/lib/auth-service"

interface UserSpaceProps {
  user: User
  currentUser: User | null
  onBack: () => void
  onLogin: () => void
  onSettings: () => void
}

export function UserSpace({ user, currentUser, onBack, onLogin, onSettings }: UserSpaceProps) {
  const isOwner = currentUser?.username === user.username
  const [selectedCell, setSelectedCell] = useState<number | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [hoveredCell, setHoveredCell] = useState<number | null>(null)
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })
  const [userCubes, setUserCubes] = useState<any[]>([])
  const [userPlanDetails, setUserPlanDetails] = useState<UserPlanDetails | null>(null)

  // Form states
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [linkUrl, setLinkUrl] = useState("")
  const [textContent, setTextContent] = useState("")
  const [caption, setCaption] = useState("")
  const [activeTab, setActiveTab] = useState("image")
  const [loading, setLoading] = useState(false)

  const loadUserCubes = async () => {
    if (user) {
      try {
        const cubes = await cubeApi.getCubes(user.username);
        const formattedCubes = cubes.map(cube => ({
          id: cube.ID?.toString() || `cube-${Date.now()}-${Math.random()}`,
          content_type: cube.ContentType || 'empty',
          content_data: cube.ContentData || '',
          caption: cube.Caption || '',
          position: cube.Position || 0,
        }));

        const cubesByPosition = new Map(formattedCubes.map(c => [c.position, c]));
        const totalCubes = Array.from({ length: user.cubeCountLimit }, (_, i) => {
          const existingCube = cubesByPosition.get(i);
          if (existingCube) return existingCube;

          return {
            id: `temp-${i}`,
            content_type: 'empty',
            content_data: '',
            caption: '',
            position: i,
          };
        });

        setUserCubes(totalCubes);
      } catch (error) {
        console.error('Failed to load cubes:', error);
      }
    }
  };

  useEffect(() => {
    loadUserCubes();
  }, [user]);


  const handleCellClick = (position: number) => {
    if (!isOwner) return
    setSelectedCell(position)
    setIsModalOpen(true)
    // Reset form
    setImageFile(null)
    setLinkUrl("")
    setTextContent("")
    setCaption("")
    setActiveTab("image")
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    setMousePosition({ x: e.clientX, y: e.clientY })
  }

  const uploadContent = async () => {
    if (selectedCell === null || !currentUser) return

    setLoading(true)
    try {
      let contentData = ""
      let contentType: "image" | "link" | "text" = "text"

      if (activeTab === "image" && imageFile) {
        try {
          const filePath = await uploadCubeImage(imageFile)
          contentData = filePath
          contentType = "image"
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to upload image'
          alert(errorMessage)
          setLoading(false)
          return
        }
      } else if (activeTab === "link" && linkUrl) {
        try {
          new URL(linkUrl)
          contentData = linkUrl
          contentType = "link"
        } catch (error) {
          alert("Please enter a valid URL")
          setLoading(false)
          return
        }
      } else if (activeTab === "text" && textContent) {
        contentData = textContent
        contentType = "text"
      }

      if (contentData) {
        try {
          await createCube(selectedCell, contentType, contentData, caption)
          setIsModalOpen(false)
          loadUserCubes(); // Refresh cubes
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to create cube'
          alert(errorMessage)
        }
      }
    } catch (error) {
      console.error("Error uploading content:", error)
    } finally {
      setLoading(false)
    }
  }

  const renderCellContent = (cube: any) => {
    if (cube.content_type === "empty" || !cube.content_type) {
      return (
        <div className="w-full h-full flex items-center justify-center">
          <Upload className="w-4 h-4 text-[#4e4e4e]" />
        </div>
      )
    }

    switch (cube.content_type) {
      case "image":
        // Ensure the image path is properly formatted with the backend URL
        const imageSrc = cube.content_data.startsWith('http') 
          ? cube.content_data 
          : `http://127.0.0.1:8080${cube.content_data}`
        return (
          <div className="w-full h-full relative overflow-hidden">
            <Image
              src={imageSrc || "/placeholder.svg"}
              alt={cube.caption || "Uploaded image"}
              fill
              className="object-cover"
            />
          </div>
        )
      case "link":
        let hostname = "Invalid URL"
        try {
          if (cube.content_data && cube.content_data.trim()) {
            const url = new URL(cube.content_data)
            hostname = url.hostname
          }
        } catch (error) {
          hostname = cube.content_data || "Invalid URL"
        }

        return (
          <div className="w-full h-full flex flex-col items-center justify-center p-1 text-white">
            <ExternalLink className="w-3 h-3 mb-1 text-blue-400" />
            <span className="text-[10px] text-center truncate w-full">{hostname}</span>
          </div>
        )
      case "text":
        return (
          <div className="w-full h-full flex items-center justify-center p-1">
            <span className="text-white text-[10px] text-center line-clamp-3">{cube.content_data}</span>
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-black pt-[42px]" onMouseMove={handleMouseMove}>
      <Navigation user={currentUser} onLogin={onLogin} onSettings={onSettings} />

      {/* User Header */}
      <div className="bg-[#0D0D0D] border-b border-[#1A1A1A] p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={onBack} className="text-white hover:bg-white/10 h-auto p-2" size="sm">
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full overflow-hidden">
                <img
                  src={user.profilePicture || "/placeholder.svg?height=40&width=40&query=user+profile"}
                  alt={user.username}
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-white text-lg font-medium">{user.username}</h1>
                  {user.isCreator && (
                    <div className="w-4 h-4 bg-yellow-400 rounded-full flex items-center justify-center">
                      <span className="text-black text-xs">★</span>
                    </div>
                  )}
                </div>
                {user.description && <p className="text-gray-400 text-sm">{user.description}</p>}
              </div>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[#0E4FF6] text-sm font-medium">{user.cubeCountLimit?.toLocaleString()} cubes</p>
            <p className="text-green-400 text-xs">{user.isPaid ? "Paid Plan" : "Free Plan"}</p>
          </div>
        </div>
      </div>

      {/* Cube Grid */}
      <div className="flex-1 overflow-auto">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(60px,1fr))] sm:grid-cols-[repeat(auto-fit,minmax(80px,1fr))] md:grid-cols-[repeat(auto-fit,minmax(100px,1fr))] gap-0">
          {userCubes.map((cube, index) => (
            <div
              key={cube.id}
              className={`aspect-square border border-[#1A1A1A] relative group ${
                isOwner ? "cursor-pointer hover:border-[#333]" : ""
              } transition-colors`}
              onClick={() => handleCellClick(index)}
              onMouseEnter={() => setHoveredCell(index)}
              onMouseLeave={() => setHoveredCell(null)}
              title={isOwner ? "Click to add content" : "View only"}
            >
              {renderCellContent(cube)}
              {isOwner && (
                <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Tooltip */}
      {hoveredCell !== null && userCubes[hoveredCell]?.caption && (
        <div
          className="fixed z-50 bg-black/90 text-white px-2 py-1 rounded text-xs pointer-events-none"
          style={{
            left: mousePosition.x + 10,
            top: mousePosition.y - 30,
          }}
        >
          {userCubes[hoveredCell].caption}
        </div>
      )}

      {/* Upload Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="bg-[#0D0D0D] border-[#1A1A1A] text-white max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm">Add Content</DialogTitle>
          </DialogHeader>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3 bg-[#1A1A1A] h-8">
              <TabsTrigger value="image" className="data-[state=active]:bg-[#333] text-xs">
                <ImageIcon className="w-3 h-3 mr-1" />
                Image
              </TabsTrigger>
              <TabsTrigger value="link" className="data-[state=active]:bg-[#333] text-xs">
                <ExternalLink className="w-3 h-3 mr-1" />
                Link
              </TabsTrigger>
              <TabsTrigger value="text" className="data-[state=active]:bg-[#333] text-xs">
                <Type className="w-3 h-3 mr-1" />
                Text
              </TabsTrigger>
            </TabsList>

            <TabsContent value="image" className="space-y-3">
              <div>
                <Label htmlFor="image-upload" className="text-xs">
                  Upload Image
                </Label>
                <Input
                  id="image-upload"
                  type="file"
                  accept="image/*"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                  className="bg-[#0D0D0D] border-[#1A1A1A] text-white text-xs h-8"
                />
              </div>
            </TabsContent>

            <TabsContent value="link" className="space-y-3">
              <div>
                <Label htmlFor="link-url" className="text-xs">
                  URL
                </Label>
                <Input
                  id="link-url"
                  type="url"
                  placeholder="https://example.com"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  className="bg-[#0D0D0D] border-[#1A1A1A] text-white text-xs h-8 placeholder:text-gray-500"
                />
              </div>
            </TabsContent>

            <TabsContent value="text" className="space-y-3">
              <div>
                <Label htmlFor="text-content" className="text-xs">
                  Text Content
                </Label>
                <Textarea
                  id="text-content"
                  placeholder="Enter your text..."
                  value={textContent}
                  onChange={(e) => setTextContent(e.target.value)}
                  className="bg-[#0D0D0D] border-[#1A1A1A] text-white text-xs min-h-[60px] placeholder:text-gray-500"
                />
              </div>
            </TabsContent>
          </Tabs>

          <div>
            <Label htmlFor="caption" className="text-xs">
              Caption (optional)
            </Label>
            <Input
              id="caption"
              placeholder="Add a caption..."
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="bg-[#0D0D0D] border-[#1A1A1A] text-white text-xs h-8 placeholder:text-gray-500"
            />
          </div>

          <div className="flex gap-2 justify-end">
            <Button
              variant="outline"
              onClick={() => setIsModalOpen(false)}
              className="border-[#1A1A1A] hover:bg-[#1A1A1A] text-white text-xs h-7"
            >
              Cancel
            </Button>
            <Button
              onClick={uploadContent}
              disabled={
                loading ||
                (activeTab === "image" && !imageFile) ||
                (activeTab === "link" && !linkUrl) ||
                (activeTab === "text" && !textContent)
              }
              className="bg-[#0E4FF6] text-white hover:bg-[#0E4FF6]/90 text-xs h-7"
            >
              {loading ? "Uploading..." : "Upload"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Footer info */}
      <div className="bg-[#0D0D0D] border-t border-[#1A1A1A] p-2">
        <div className="max-w-7xl mx-auto text-center">
          <p className="text-gray-400 text-xs">
            {isOwner ? "Your HundredCube space" : `Viewing ${user.username}'s HundredCube space`} •{" "}
            {user.cubeCountLimit} cubes available
          </p>
        </div>
      </div>
    </div>
  )
}
