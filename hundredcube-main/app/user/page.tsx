"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Navigation } from "@/components/navigation"
import { PaymentModal } from "@/components/payment-modal"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { ImageIcon, ExternalLink, Type, Upload } from "lucide-react"
import { loadUser, isAuthenticated } from "@/lib/auth-service"
import { cubeApi } from "@/lib/api"
import { createCube, uploadCubeImage, updateCube } from "@/lib/cube-service"
import { useRouter } from "next/navigation"
import { APIUser, User, UserPlanDetails, transformAPIUserToUser } from "@/lib/types"
import Image from "next/image"

export default function UserPage() {
  const router = useRouter()
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [hoveredCell, setHoveredCell] = useState<number | null>(null)
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [authLoading, setAuthLoading] = useState(true)
  const [userPlanDetails, setUserPlanDetails] = useState<UserPlanDetails | null>(null)

  const [selectedCell, setSelectedCell] = useState<number | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [linkUrl, setLinkUrl] = useState("")
  const [textContent, setTextContent] = useState("")
  const [caption, setCaption] = useState("")
  const [activeTab, setActiveTab] = useState("image")
  const [loading, setLoading] = useState(false)

  // User cubes data
  const [userCubes, setUserCubes] = useState<any[]>([])

  const fetchUserPlan = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      if (!token) {
        console.log('No token found, skipping plan details fetch.');
        return;
      }
      const response = await fetch('http://127.0.0.1:8080/api/user/plan', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data: UserPlanDetails = await response.json();
      setUserPlanDetails(data);
    } catch (error) {
      console.error('Error fetching user plan details:', error);
    }
  };

  // Check if user is authenticated on load
  useEffect(() => {
    const checkAuth = async () => {
      if (isAuthenticated()) {
        try {
          const user = await loadUser();
          // Enforce correct cubeCountLimit
          setCurrentUser({
            ...user,
            cubeCountLimit: user.isPaid ? 1_000_000 : 100,
          });
        } catch (error) {
          console.error('Failed to load user:', error);
          router.push('/');
        }
      } else {
        router.push('/');
      }
      setAuthLoading(false);
    };
    
    checkAuth();
  }, [router])

  // Fetch user plan details on component mount or currentUser change
  useEffect(() => {
    if (currentUser) {
      fetchUserPlan();
    }
  }, [currentUser]);

  // Load user cubes when user is authenticated
  useEffect(() => {
    const loadUserCubes = async () => {
      if (currentUser) {
        try {
          const cubes = await cubeApi.getCubes();
          console.log('API Response - Raw cubes:', cubes);
          
          // Transform API response to match our expected format
          const formattedCubes = cubes.map(cube => {
            console.log('Processing cube:', cube);
            return {
              id: cube.ID?.toString() || `cube-${Date.now()}-${Math.random()}`,
              content_type: cube.ContentType || 'empty',
              content_data: cube.ContentData || '',
              caption: cube.Caption || '',
              position: cube.Position || 0,
            };
          });
          
          console.log('Formatted cubes:', formattedCubes);
          
          // Fill in any missing cubes up to the user's limit
          const totalCubes = Array.from({ length: userPlanDetails?.cube_count_limit || currentUser.cubeCountLimit }, (_, i) => {
            const existingCube = formattedCubes.find(c => c.position === i);
            if (existingCube) return existingCube;
            
            return {
              id: `temp-${i}`,
              content_type: 'empty',
              content_data: '',
              caption: '',
              position: i,
            };
          });
          
          console.log('Total cubes after filling:', totalCubes);
          setUserCubes(totalCubes);
        } catch (error) {
          console.error('Failed to load cubes:', error);
        }
      }
    };
    
    loadUserCubes();
  }, [currentUser, userPlanDetails])

  const handleSettings = () => {
    router.push('/settings');
  }

  const handleUpgrade = () => {
    if (currentUser) {
      setShowPaymentModal(true)
    }
  }
  
  const handlePaymentSuccess = async () => {
    // Reload user data after successful payment
    try {
      const updatedUser = await loadUser()
      setCurrentUser(updatedUser)
      setShowPaymentModal(false)
      
      // Reload cubes with new limits
      const cubes = await cubeApi.getCubes()
      const formattedCubes = cubes.map(cube => ({
        id: cube.id?.toString() || `cube-${Date.now()}-${Math.random()}`,
        content_type: cube.content_type || 'empty',
        content_data: cube.content_data || '',
        caption: cube.caption || '',
        position: cube.position || 0,
      }))

      // Fill in any missing cubes up to the user's new limit
       const totalCubes = Array.from({ length: userPlanDetails?.cube_count_limit || updatedUser.cubeCountLimit }, (_, i) => {
         const existingCube = formattedCubes.find(c => c.position === i);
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
       console.error('Failed to update user after payment:', error);
     }
   }

  const handleMouseMove = (e: React.MouseEvent) => {
    setMousePosition({ x: e.clientX, y: e.clientY })
  }

  const handleCubeClick = (position: number) => {
    setSelectedCell(position)
    setIsModalOpen(true)
    
    // Check if the cube already has content
    const cube = userCubes[position]
    if (cube && cube.content_type && cube.content_type !== "empty") {
      // Set the active tab based on the content type
      setActiveTab(cube.content_type)
      // Pre-fill the form with existing data
      if (cube.content_type === "link") {
        setLinkUrl(cube.content_data || "")
      } else if (cube.content_type === "text") {
        setTextContent(cube.content_data || "")
      }
      // Set caption regardless of content type
      setCaption(cube.caption || "")
    } else {
      // Reset form for empty cubes
      setImageFile(null)
      setLinkUrl("")
      setTextContent("")
      setCaption("")
      setActiveTab("image")
    }
  }

  const renderCubeContent = (cube: any) => {
    if (cube.content_type === "empty" || !cube.content_type) {
      return (
        <div className="w-full h-full flex items-center justify-center">
          <Upload className="w-4 h-4 text-[#4e4e4e]" />
        </div>
      )
    }

    switch (cube.content_type) {
      case "image":
        console.log("Rendering image cube:", cube.content_data)
        // Ensure the image path is properly formatted with the backend URL
        let imageSrc = "/placeholder.svg"
        if (cube.content_data) {
          imageSrc = cube.content_data.startsWith('http') 
            ? cube.content_data 
            : `http://127.0.0.1:8080${cube.content_data}`
          console.log("Final image source:", imageSrc)
        }
        return (
          <div className="w-full h-full relative overflow-hidden">
            <Image
              src={imageSrc}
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

  const uploadContent = async () => {
    if (selectedCell === null || !currentUser) return

    setLoading(true)
    try {
      let contentData = ""
      let contentType: "image" | "link" | "text" = "text"
      const existingCube = userCubes[selectedCell]

      if (activeTab === "image") {
        // If we're editing an existing image and no new file is selected, keep the existing image
        if (existingCube?.content_type === "image" && !imageFile) {
          contentData = existingCube.content_data
          contentType = "image"
          console.log("Keeping existing image:", contentData)
        } else if (imageFile) {
          // Check image upload limits for new uploads
          if ((currentUser.maxImageUploads || 0) > 0 && 
              (currentUser.imageUploads || 0) >= (currentUser.maxImageUploads || 0) && 
              existingCube?.content_type !== "image") {
            alert(`Image upload limit reached! You can upload up to ${currentUser.maxImageUploads || 0} images.`)
            setLoading(false)
            return
          }

          try {
            // Upload the new image
            const filePath = await uploadCubeImage(imageFile)
            contentData = filePath
            contentType = "image"
            console.log("Uploaded new image:", contentData)
          } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Failed to upload image'
            alert(errorMessage)
            setLoading(false)
            return
          }
        } else {
          // No existing image and no new file selected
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
          // Check if the cube already exists and has content
          const existingCube = userCubes[selectedCell];
          const isUpdate = existingCube && existingCube.content_type && existingCube.content_type !== "empty";
          
          console.log("Is this an update?", isUpdate);
          console.log("Content type:", contentType);
          console.log("Content data:", contentData);
          
          if (isUpdate) {
            await updateCube(selectedCell, contentType, contentData, caption)
          } else {
            await createCube(selectedCell, contentType, contentData, caption)
          }
          
          // Refresh user data if an image was uploaded to update the image count
          if (contentType === "image") {
            const updatedUser = await loadUser()
            setCurrentUser(updatedUser)
          }
          
          // Refresh the cubes data
          const cubes = await cubeApi.getCubes()
          console.log('After upload - Raw cubes:', cubes)
          
          const formattedCubes = cubes.map(cube => ({
            id: cube.ID?.toString() || `cube-${Date.now()}-${Math.random()}`,
            content_type: cube.ContentType || 'empty',
            content_data: cube.ContentData || '',
            caption: cube.Caption || '',
            position: cube.Position || 0,
          }))
          
          console.log('After upload - Formatted cubes:', formattedCubes)
          
          // Fill in any missing cubes up to the user's limit
          const totalCubes = Array.from({ length: userPlanDetails?.cube_count_limit || currentUser.cubeCountLimit }, (_, i) => {
            const existingCube = formattedCubes.find(c => c.position === i);
            if (existingCube) return existingCube;
            
            return {
              id: `temp-${i}`,
              content_type: 'empty',
              content_data: '',
              caption: '',
              position: i,
            };
          });
          
          console.log('After upload - Total cubes:', totalCubes)
          setUserCubes(totalCubes)
          setIsModalOpen(false)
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

  // Show loading while checking auth
  if (authLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    )
  }

  // If no user, redirect to home
  if (!currentUser) {
    return null; // Router will handle the redirect
  }

  return (
    <div className="min-h-screen bg-black pt-[42px]" onMouseMove={handleMouseMove}>
      <Navigation
        user={currentUser}
        onSettings={handleSettings}
        onBuildCubes={() => router.push('/user')}
      />

      {/* User Stats Bar */}
      <div className="bg-[#0D0D0D] border-b border-[#1A1A1A] px-4 py-2">
        <div className="flex items-center justify-between text-xs text-gray-400">
          <div>
            <span className="text-white">{currentUser.username}</span> •{" "}
            {userPlanDetails?.plan || (currentUser.isPaid ? "Pro Plan" : "Free Plan")}
          </div>
          <div className="flex gap-4">
            <span>
              Cubes: {userCubes.filter((c) => c.content_type !== "empty").length}/{userPlanDetails?.cube_count_limit || (currentUser.isPaid ? 1000 : 100)}
            </span>
            <span>
              Images: {userCubes.filter((c) => c.content_type === "image").length}/{userPlanDetails?.max_image_uploads || (currentUser.isPaid ? "Unlimited" : 50)}
            </span>
          </div>
        </div>
      </div>

      {/* User's Own Cube Grid */}
      <div className="flex-1 overflow-auto">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(60px,1fr))] sm:grid-cols-[repeat(auto-fit,minmax(80px,1fr))] md:grid-cols-[repeat(auto-fit,minmax(100px,1fr))] gap-0 min-h-screen">
          {userCubes.map((cube, index) => (
            <div
              key={`${currentUser?.id || 'user'}-${index}`}
              className="aspect-square border border-[#1A1A1A] relative group cursor-pointer hover:border-[#333] transition-colors"
              onClick={() => handleCubeClick(index)}
              onMouseEnter={() => setHoveredCell(index)}
              onMouseLeave={() => setHoveredCell(null)}
            >
              {cube.content_type === "empty" ? (
                <div className="w-full h-full flex items-center justify-center">
                  <Upload className="w-4 h-4 text-[#4e4e4e]" />
                </div>
              ) : (
                renderCubeContent(cube)
              )}
              <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          ))}
        </div>
      </div>

      {/* Tooltip for captions in user's own space */}
      {hoveredCell !== null && userCubes[hoveredCell]?.caption && (
        <div
          className="fixed z-50 bg-black/90 text-white px-2 py-1 rounded text-xs pointer-events-none border border-[#1A1A1A]"
          style={{
            left: mousePosition.x + 10,
            top: mousePosition.y - 30,
          }}
        >
          {userCubes[hoveredCell].caption}
        </div>
      )}

      {/* Payment Modal */}
      {showPaymentModal && currentUser && currentUser.id && (
        <PaymentModal
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          onSuccess={handlePaymentSuccess}
          userId={currentUser.id.toString()}
          userEmail={currentUser.email}
        />
      )}

      {/* Upload Modal */}
      {isModalOpen && (
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent className="bg-[#0D0D0D] border-[#1A1A1A] text-white max-w-sm">
            <DialogHeader>
            <DialogTitle className="text-sm">
              {userCubes[selectedCell || 0]?.content_type && userCubes[selectedCell || 0]?.content_type !== "empty" 
                ? "Edit Content" 
                : "Add Content"}
            </DialogTitle>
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
                    Upload Image {currentUser.isPaid ? "(Unlimited)" : `(${currentUser.imageUploads || 0}/${currentUser.maxImageUploads || 0} used)`}
                  </Label>
                  
                  {/* Show existing image if editing an image cube */}
                  {selectedCell !== null && 
                   userCubes[selectedCell]?.content_type === "image" && 
                   userCubes[selectedCell]?.content_data && (
                    <div className="mb-2">
                      <p className="text-xs text-gray-400 mb-1">Current image:</p>
                      <div className="relative w-full h-24 overflow-hidden rounded border border-[#1A1A1A]">
                        <Image
                          src={userCubes[selectedCell].content_data.startsWith('http') 
                            ? userCubes[selectedCell].content_data 
                            : `http://127.0.0.1:8080${userCubes[selectedCell].content_data}`}
                          alt="Current image"
                          fill
                          className="object-cover"
                        />
                      </div>
                    </div>
                  )}
                  
                  <div className="relative">
                    <input
                      id="image-upload"
                      type="file"
                      accept="image/*"
                      onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      disabled={(currentUser.maxImageUploads || 0) > 0 && (currentUser.imageUploads || 0) >= (currentUser.maxImageUploads || 0)}
                    />
                    <div className="bg-[#0D0D0D] border border-[#1A1A1A] rounded-md px-3 py-2 text-white text-xs h-8 flex items-center justify-between cursor-pointer hover:border-[#333] transition-colors">
                      <span className={imageFile ? "text-white" : "text-gray-500"}>
                        {imageFile ? imageFile.name : "Choose file..."}
                      </span>
                      <div className="bg-[#1A1A1A] px-2 py-1 rounded text-xs">Browse</div>
                    </div>
                  </div>
                  {((currentUser.maxImageUploads || 0) > 0 && (currentUser.imageUploads || 0) >= (currentUser.maxImageUploads || 0)) && (
                    <p className="text-red-400 text-xs mt-1">Image upload limit reached!</p>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="link" className="space-y-3">
                <div>
                  <Label htmlFor="link-url" className="text-xs">
                    URL (Unlimited)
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
                    Text Content (Unlimited)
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
                className="border-[#333] hover:bg-[#1A1A1A] text-gray-300 hover:text-white text-xs h-7 bg-transparent"
              >
                Cancel
              </Button>
              <Button
                onClick={uploadContent}
                disabled={
                  loading ||
                  (activeTab === "image" &&
                    // For new image uploads, require a file
                    ((!userCubes[selectedCell || 0]?.content_type || userCubes[selectedCell || 0]?.content_type === "empty") && !imageFile) ||
                    // Check image upload limits for new uploads
                    ((currentUser.maxImageUploads || 0) > 0 && (currentUser.imageUploads || 0) >= (currentUser.maxImageUploads || 0) && 
                     (!userCubes[selectedCell || 0]?.content_type || userCubes[selectedCell || 0]?.content_type !== "image"))) ||
                  (activeTab === "link" && !linkUrl) ||
                  (activeTab === "text" && !textContent)
                }
                className="bg-[#0E4FF6] text-white hover:bg-[#0E4FF6]/90 text-xs h-7"
              >
                {loading ? "Uploading..." : 
                  (userCubes[selectedCell || 0]?.content_type && userCubes[selectedCell || 0]?.content_type !== "empty") 
                    ? "Replace" 
                    : "Upload"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
