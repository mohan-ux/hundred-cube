"use client"

import type React from "react"

import { useState } from "react"
import { Upload, ExternalLink, ImageIcon } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import Image from "next/image"
import { createCube } from "@/lib/cube-service"

interface CubeData {
  id: string
  content_type: "image" | "link" | "text" | "empty"
  content_data: string
  caption?: string
  position: number
}

interface CubeGridProps {
  isOwner: boolean
  cubes: CubeData[]
  onUpload?: (position: number, data: any) => void
}

export function CubeGrid({ isOwner, cubes, onUpload }: CubeGridProps) {
  const [selectedCell, setSelectedCell] = useState<number | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [hoveredCell, setHoveredCell] = useState<number | null>(null)
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })

  // Form states
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [linkUrl, setLinkUrl] = useState("")
  const [textContent, setTextContent] = useState("")
  const [caption, setCaption] = useState("")
  const [activeTab, setActiveTab] = useState("image")
  const [loading, setLoading] = useState(false)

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

  const [error, setError] = useState("")

  const uploadContent = async () => {
    if (selectedCell === null || !onUpload) return

    setLoading(true)
    setError("")
    try {
      let contentData = ""
      let contentType: "image" | "link" | "text" = "text"

      if (activeTab === "image" && imageFile) {
        // In a real implementation, we would upload the image to a storage service
        // and get back a URL. For now, we'll use a placeholder URL
        contentData = "https://placeholder.com/image.jpg"
        contentType = "image"
      } else if (activeTab === "link" && linkUrl) {
        try {
          new URL(linkUrl)
          contentData = linkUrl
          contentType = "link"
        } catch (error) {
          setError("Please enter a valid URL")
          setLoading(false)
          return
        }
      } else if (activeTab === "text" && textContent) {
        contentData = textContent
        contentType = "text"
      }

      if (contentData) {
        // Create the cube using our API
        await createCube(selectedCell, contentType, contentData, caption)
        
        // Update the local state through the parent component
        await onUpload(selectedCell, {
          content_type: contentType,
          content_data: contentData,
          caption: caption,
        })
        
        setIsModalOpen(false)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create cube')
      console.error("Error uploading content:", err)
    } finally {
      setLoading(false)
    }
  }

  const renderCellContent = (cube: CubeData) => {
    if (cube.content_type === "empty") {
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
    <div className="flex-1 bg-black overflow-auto" onMouseMove={handleMouseMove}>
      {/* Grid */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(60px,1fr))] sm:grid-cols-[repeat(auto-fit,minmax(80px,1fr))] md:grid-cols-[repeat(auto-fit,minmax(100px,1fr))] gap-0 p-0">
        {cubes.map((cube, index) => (
          <div
            key={cube.id}
            className={`aspect-square border border-[#1A1A1A] ${
              isOwner ? "cursor-pointer hover:border-[#333]" : "cursor-default"
            } transition-colors relative group`}
            onClick={() => handleCellClick(index)}
            onMouseEnter={() => setHoveredCell(index)}
            onMouseLeave={() => setHoveredCell(null)}
          >
            {renderCellContent(cube)}
            {isOwner && (
              <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity" />
            )}
          </div>
        ))}
      </div>

      {/* Tooltip */}
      {hoveredCell !== null && cubes[hoveredCell]?.caption && (
        <div
          className="fixed z-50 bg-black/90 text-white px-2 py-1 rounded text-xs pointer-events-none"
          style={{
            left: mousePosition.x + 10,
            top: mousePosition.y - 30,
          }}
        >
          {cubes[hoveredCell].caption}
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
    </div>
  )
}
