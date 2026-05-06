/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { UserPlus, Trash2, Phone, User, QrCode, Edit2, X, RefreshCw, Download, CheckSquare, Square, Users, HeartPulse, Activity, ShieldAlert } from "lucide-react";

interface Contact {
  id: string;
  name: string;
  mobile: string;
}

export default function App() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showMergedQR, setShowMergedQR] = useState(false);
  const [errors, setErrors] = useState<{name?: string; mobile?: string}>({});

  const validate = () => {
    const newErrors: {name?: string; mobile?: string} = {};
    if (!name.trim()) {
      newErrors.name = "Full name is required";
    }
    if (!mobile.trim()) {
      newErrors.mobile = "Mobile number is required";
    } else if (!/^\+?[\d\s\-()]{7,20}$/.test(mobile.trim())) {
      newErrors.mobile = "Please enter a valid mobile number";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const fetchContacts = async () => {
    try {
      const res = await fetch("/api/contacts");
      const data = await res.json();
      setContacts(data);
    } catch (error) {
      console.error("Failed to fetch contacts", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    if (editingId) {
      try {
        const res = await fetch(`/api/contacts/${editingId}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ name, mobile }),
        });
        const updatedContact = await res.json();
        setContacts(contacts.map((c) => (c.id === editingId ? updatedContact : c)));
        setEditingId(null);
        setName("");
        setMobile("");
      } catch (error) {
        console.error("Failed to update contact", error);
      }
    } else {
      try {
        const res = await fetch("/api/contacts", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ name, mobile }),
        });
        const newContact = await res.json();
        setContacts([...contacts, newContact]);
        setName("");
        setMobile("");
      } catch (error) {
        console.error("Failed to add contact", error);
      }
    }
  };

  const handleEditInit = (contact: Contact) => {
    setEditingId(contact.id);
    setName(contact.name);
    setMobile(contact.mobile);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setName("");
    setMobile("");
    setErrors({});
  };

  const handleDownloadQR = (contact: Contact) => {
    const canvas = document.getElementById(`qr-${contact.id}`) as HTMLCanvasElement;
    if (canvas) {
      const pngUrl = canvas.toDataURL("image/png");
      const downloadLink = document.createElement("a");
      downloadLink.href = pngUrl;
      downloadLink.download = `${contact.name.replace(/\s+/g, '_')}_QR.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await fetch(`/api/contacts/${id}`, { method: "DELETE" });
      setContacts(contacts.filter((c) => c.id !== id));
      if (selectedIds.has(id)) {
        const newSelected = new Set(selectedIds);
        newSelected.delete(id);
        setSelectedIds(newSelected);
      }
    } catch (error) {
      console.error("Failed to delete contact", error);
    }
  };

  const handleToggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedIds.size === contacts.length && contacts.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(contacts.map(c => c.id)));
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    try {
      const idsArray = Array.from(selectedIds);
      await fetch('/api/contacts/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: idsArray })
      });
      setContacts(contacts.filter(c => !selectedIds.has(c.id)));
      setSelectedIds(new Set());
      setShowMergedQR(false);
    } catch (error) {
      console.error("Failed to delete contacts", error);
    }
  };

  const generateBulkVCard = () => {
    const selectedContacts = contacts.filter(c => selectedIds.has(c.id));
    return selectedContacts.map(generateVCard).join('\n');
  };

  const downloadBulkQR = () => {
    const canvas = document.getElementById('bulk-qr') as HTMLCanvasElement;
    if (canvas) {
      const pngUrl = canvas.toDataURL("image/png");
      const downloadLink = document.createElement("a");
      downloadLink.href = pngUrl;
      downloadLink.download = `Bulk_Contacts_QR.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
    }
  };

  // Generates vCard format for QR code
  const generateVCard = (contact: Contact) => {
    return `BEGIN:VCARD\nVERSION:3.0\nFN:${contact.name}\nTEL:${contact.mobile}\nEND:VCARD`;
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center px-4 py-8 sm:p-8 md:p-12 lg:p-16 font-sans text-gray-900">
      <div className="w-full max-w-5xl space-y-8 lg:space-y-12">
        
        {/* Header */}
        <header className="text-center space-y-4">
          <div className="inline-flex items-center justify-center p-4 lg:p-5 bg-blue-600 rounded-3xl shadow-xl shadow-blue-200 mb-2">
            <HeartPulse className="w-10 h-10 lg:w-12 lg:h-12 text-white" strokeWidth={2.5} />
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-gray-900">
            Save<span className="text-blue-600">Life</span>
          </h1>
          <p className="text-base md:text-lg text-gray-500 max-w-xl mx-auto font-medium px-2">
            Emergency contact manager. Generate QR codes instantly so responders can easily access critical health network details.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          
          {/* Add/Edit Contact Form Segment and Settings */}
          <div className="lg:col-span-5 flex flex-col gap-8 lg:sticky lg:top-8">
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100">
              <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                {editingId ? (
                  <>
                    <Edit2 className="w-6 h-6 text-blue-500" />
                    Edit Emergency Contact
                  </>
                ) : (
                  <>
                    <UserPlus className="w-6 h-6 text-blue-500" />
                    Add Emergency Contact
                  </>
                )}
              </h2>
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700 ml-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <User className={`h-5 w-5 ${errors.name ? 'text-rose-400' : 'text-gray-400'}`} />
                    </div>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors({...errors, name: undefined});
                      }}
                      className={`block w-full pl-10 pr-4 py-3 bg-gray-50 border rounded-xl focus:ring-2 transition-all shadow-sm outline-none ${errors.name ? 'border-rose-400 focus:ring-rose-500 focus:border-rose-500' : 'border-gray-200 focus:ring-blue-500 focus:border-blue-500'}`}
                      placeholder="Jane Doe (ICE)"
                    />
                  </div>
                  {errors.name && <p className="text-sm text-rose-500 ml-1 mt-1">{errors.name}</p>}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700 ml-1">
                    Mobile Number <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Phone className={`h-5 w-5 ${errors.mobile ? 'text-rose-400' : 'text-gray-400'}`} />
                    </div>
                    <input
                      type="tel"
                      value={mobile}
                      onChange={(e) => {
                        setMobile(e.target.value);
                        if (errors.mobile) setErrors({...errors, mobile: undefined});
                      }}
                      className={`block w-full pl-10 pr-4 py-3 bg-gray-50 border rounded-xl focus:ring-2 transition-all shadow-sm outline-none ${errors.mobile ? 'border-rose-400 focus:ring-rose-500 focus:border-rose-500' : 'border-gray-200 focus:ring-blue-500 focus:border-blue-500'}`}
                      placeholder="+1 (555) 000-0000"
                    />
                  </div>
                  {errors.mobile && <p className="text-sm text-rose-500 ml-1 mt-1">{errors.mobile}</p>}
                </div>

                <div className="pt-2 space-y-3">
                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-2 py-3.5 px-4 bg-gray-900 hover:bg-gray-800 text-white font-semibold rounded-xl shadow-md hover:shadow-lg transition-all active:scale-[0.98]"
                  >
                    {editingId ? (
                      <>
                        <RefreshCw className="w-5 h-5" />
                        Update Contact
                      </>
                    ) : (
                      "Create Contact & QR Code"
                    )}
                  </button>
                  
                  {editingId && (
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="w-full flex items-center justify-center gap-2 py-3.5 px-4 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold rounded-xl shadow-sm transition-all active:scale-[0.98]"
                    >
                      <X className="w-5 h-5" />
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>

          {/* Contact List Segment */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-1">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                Emergency Network
                <span className="text-sm font-bold bg-blue-50 text-blue-600 py-1 px-3 rounded-full ml-2">
                  {contacts.length}
                </span>
              </h2>
              {contacts.length > 0 && (
                <button
                  onClick={handleSelectAll}
                  className="text-sm font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1.5 transition-colors"
                >
                  {selectedIds.size === contacts.length ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                  {selectedIds.size === contacts.length ? "Deselect All" : "Select All"}
                </button>
              )}
            </div>

            {selectedIds.size > 0 && (
              <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm animate-in fade-in slide-in-from-top-2 duration-200">
                <span className="font-semibold text-blue-900 flex items-center gap-2">
                  <span className="bg-blue-600 text-white w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-xs sm:text-sm">
                    {selectedIds.size}
                  </span>
                  selected
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => setShowMergedQR(true)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 px-4 py-2 sm:py-2.5 rounded-xl transition-colors shadow-sm whitespace-nowrap"
                  >
                    <ShieldAlert className="w-4 h-4" />
                    Merged QR
                  </button>
                  <button
                    onClick={handleBulkDelete}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 text-sm font-medium text-red-600 hover:text-red-700 bg-red-100 hover:bg-red-200 px-4 py-2 sm:py-2.5 rounded-xl transition-colors whitespace-nowrap"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              </div>
            )}

            {loading ? (
              <div className="flex justify-center items-center py-20 text-gray-400">
                <div className="animate-pulse flex flex-col items-center">
                  <QrCode className="w-12 h-12 mb-4 opacity-50" />
                  <span>Loading contacts...</span>
                </div>
              </div>
            ) : contacts.length === 0 ? (
              <div className="text-center py-24 px-6 bg-white border border-gray-100 border-dashed rounded-3xl">
                <User className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-1">No contacts yet</h3>
                <p className="text-gray-500">Your added contacts will appear here beautifully.</p>
              </div>
            ) : (
              <div className="grid gap-4 sm:gap-6">
                {contacts.map((contact) => (
                  <div
                    key={contact.id}
                    className={`bg-white rounded-3xl p-5 sm:p-6 shadow-sm border flex flex-col sm:flex-row gap-5 sm:gap-6 items-center sm:items-start group transition-all hover:shadow-md cursor-pointer ${selectedIds.has(contact.id) ? 'border-blue-500 ring-1 ring-blue-500' : 'border-gray-100'}`}
                    onClick={() => handleToggleSelect(contact.id)}
                  >
                    <div className="absolute hidden">
                      {/* Interactive toggle for screen readers or tab navigation later if needed, handled by card click */}
                    </div>
                    <div className="bg-white p-2 rounded-2xl shadow-sm border border-gray-100 w-[140px] h-[140px] flex-shrink-0 flex items-center justify-center relative mx-auto sm:mx-0">
                      <div className="absolute -top-3 -left-3 z-10">
                        <button
                          type="button"
                          className="bg-white rounded-full p-1 shadow border border-gray-200 text-blue-600 hover:bg-blue-50"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleSelect(contact.id);
                          }}
                        >
                          {selectedIds.has(contact.id) ? (
                            <CheckSquare className="w-5 h-5" />
                          ) : (
                            <Square className="w-5 h-5 text-gray-300" />
                          )}
                        </button>
                      </div>
                      <QRCodeCanvas
                        id={`qr-${contact.id}`}
                        value={generateVCard(contact)}
                        size={120}
                        level="H"
                        includeMargin={false}
                        fgColor="#000000"
                      />
                    </div>
                    
                    <div className="flex-grow flex flex-col sm:h-[120px] justify-center text-center sm:text-left">
                      <h3 className="text-2xl font-bold text-gray-900 mb-1.5">{contact.name}</h3>
                      <p className="text-gray-500 font-medium font-mono text-sm tracking-tight mb-4">
                        {contact.mobile}
                      </p>
                      
                      <div className="mt-auto flex justify-center sm:justify-start gap-3 flex-wrap">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDownloadQR(contact); }}
                          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 text-sm font-medium text-emerald-600 hover:text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-4 py-2 sm:py-2.5 rounded-xl transition-colors"
                        >
                          <Download className="w-4 h-4" />
                          <span className="hidden sm:inline">Download</span>
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleEditInit(contact); }}
                          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-4 py-2 sm:py-2.5 rounded-xl transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                          <span className="hidden leading-tight sm:inline">Edit</span>
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDelete(contact.id); }}
                          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 text-sm font-medium text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 px-4 py-2 sm:py-2.5 rounded-xl transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span className="hidden sm:inline">Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Merged QR Modal */}
      {showMergedQR && selectedIds.size > 0 && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-sm w-full shadow-2xl relative flex flex-col items-center">
            <button 
              onClick={() => setShowMergedQR(false)}
              className="absolute top-3 right-3 sm:top-4 sm:right-4 p-2 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="inline-flex items-center justify-center p-3 sm:p-4 bg-blue-100 text-blue-600 rounded-2xl mb-4 sm:mb-5">
              <ShieldAlert className="w-6 h-6 sm:w-8 sm:h-8" />
            </div>
            
            <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-1.5 text-center">Merged Network QR</h3>
            <p className="text-sm sm:text-base text-gray-500 mb-6 text-center">
              Share {selectedIds.size} emergency contacts in a single scan.
            </p>

            <div className="bg-white p-3 sm:p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-center mb-6 lg:mb-8 w-full max-w-[280px] sm:max-w-[320px] mx-auto aspect-square">
              <QRCodeCanvas
                id="bulk-qr"
                value={generateBulkVCard()}
                size={300}
                level="H"
                includeMargin={false}
                fgColor="#000000"
                style={{ width: '100%', height: '100%', maxWidth: '300px' }}
              />
            </div>

            <button
              onClick={downloadBulkQR}
              className="w-full flex items-center justify-center gap-2 py-3.5 sm:py-4 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-sm transition-all active:scale-[0.98]"
            >
              <Download className="w-5 h-5" />
              Download Merged QR
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
