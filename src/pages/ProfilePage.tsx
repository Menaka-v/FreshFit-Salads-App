import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { User, Save, MapPin, Plus, Trash2, HeartHandshake, Heart } from 'lucide-react';
import { useAuth } from '@/src/context/AuthContext';
import { useToast } from '@/src/context/ToastContext';
import {
  updateProfile,
  getSalads,
  getFavoriteCustomSalads,
  isLocalDemoId,
} from '@/src/services/api';
import SaladCard from '@/src/components/SaladCard';
import type { Address, Salad, CustomSalad } from '@/src/types';

const DIET_OPTS = ['Vegan', 'Keto', 'Low-Carb', 'High-Protein', 'Gluten-Free'];
const ALLERGY_OPTS = ['nuts', 'dairy', 'gluten', 'soy', 'sesame', 'fish', 'eggs'];

export default function ProfilePage() {
  const { user, favoriteSaladIds, setUser } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [calorieGoal, setCalorieGoal] = useState(user?.calorieGoal || 2000);
  const [dietPrefs, setDietPrefs] = useState<string[]>(user?.dietaryPreferences || []);
  const [allergies, setAllergies] = useState<string[]>(user?.allergies || []);
  const [addresses, setAddresses] = useState<Address[]>(user?.savedAddresses || []);
  const [newStreet, setNewStreet] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newZip, setNewZip] = useState('');
  const [saving, setSaving] = useState(false);

  const [favSalads, setFavSalads] = useState<Salad[]>([]);
  const [customFavs, setCustomFavs] = useState<CustomSalad[]>([]);

  // Reset form state whenever a different user logs in
  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setPhone(user.phone || '');
    setCalorieGoal(user.calorieGoal || 2000);
    setDietPrefs(user.dietaryPreferences || []);
    setAllergies(user.allergies || []);
    setAddresses(user.savedAddresses || []);
  }, [user?.id, user]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([getSalads(), getFavoriteCustomSalads(user.id)]).then(([allSalads, custom]) => {
      if (!active) return;
      setFavSalads(allSalads.filter((s) => favoriteSaladIds.includes(s.id)));
      setCustomFavs(custom);
    });
    return () => {
      active = false;
    };
  }, [user?.id, favoriteSaladIds]);

  if (!user) return null;

  const toggle = (list: string[], val: string, setter: (v: string[]) => void) => {
    setter(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const handleAddAddress = () => {
    if (!newStreet.trim() || !newCity.trim()) return;
    const addr: Address = {
      id: `addr_${Date.now()}`,
      label: addresses.length === 0 ? 'Home' : 'Secondary',
      street: newStreet.trim(),
      city: newCity.trim(),
      state: 'CA',
      zipCode: newZip.trim() || '94110',
    };
    setAddresses((prev) => [...prev, addr]);
    setNewStreet('');
    setNewCity('');
    setNewZip('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateProfile(user.id, {
        name,
        phone,
        calorieGoal: Number(calorieGoal) || 2000,
        dietaryPreferences: dietPrefs,
        allergies,
        savedAddresses: addresses,
      });
      setUser(updated);
      showToast('Profile and dietary preferences saved.');
    } catch (err: any) {
      showToast(err.message || 'Unable to save profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen leaf-pattern-bg py-10 sm:py-14">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-[#EEF5EA] text-[#4A7C59] flex items-center justify-center">
              <User className="w-5 h-5" />
            </span>
            <div>
              <h1 className="font-display text-3xl font-semibold text-[#1D3124]">
                {user.name}&apos;s Profile &amp; Preferences
              </h1>
              <p className="text-xs text-[#607465]">{user.email}</p>
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold border ${
              isLocalDemoId(user.id)
                ? 'bg-[#FDF5EC] border-[#ECCFB1] text-[#8A4D26]'
                : 'bg-[#EEF5EA] border-[#CFE0C8] text-[#2E523A]'
            }`}
          >
            {isLocalDemoId(user.id) ? 'Offline Local Demo Account' : 'Synced with Supabase'}
          </span>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          {/* Personal Info */}
          <div className="rounded-2xl bg-white border border-[#DFEAD9] p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#1D3124]">Personal Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#4A5E50] mb-1">Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE5D8] bg-[#FAFBF9] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A5E50] mb-1">Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE5D8] bg-[#FAFBF9] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A5E50] mb-1">
                  Daily Calorie Target
                </label>
                <input
                  type="number"
                  min={1200}
                  max={4500}
                  value={calorieGoal}
                  onChange={(e) => setCalorieGoal(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#DCE5D8] bg-[#FAFBF9] px-3.5 py-2.5 text-sm font-mono"
                />
              </div>
            </div>
          </div>

          {/* Dietary & Allergy Preferences */}
          <div className="rounded-2xl bg-white border border-[#DFEAD9] p-6 space-y-5">
            <div className="flex items-center gap-2">
              <HeartHandshake className="w-4 h-4 text-[#4A7C59]" />
              <h2 className="font-display text-xl font-semibold text-[#1D3124]">
                Dietary Goals & Allergies
              </h2>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#4A5E50] mb-2">
                Preferred Diet Styles (used for personalized salad picks)
              </span>
              <div className="flex flex-wrap gap-2">
                {DIET_OPTS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggle(dietPrefs, d, setDietPrefs)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
                      dietPrefs.includes(d)
                        ? 'bg-[#4A7C59] border-[#4A7C59] text-white'
                        : 'bg-[#FAFBF9] border-[#DCE5D8] text-[#4B5E51]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#4A5E50] mb-2">
                Allergen Warnings (highlighted automatically in Build Your Own Salad)
              </span>
              <div className="flex flex-wrap gap-2">
                {ALLERGY_OPTS.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => toggle(allergies, a, setAllergies)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize border transition-colors ${
                      allergies.includes(a)
                        ? 'bg-[#C67D4E] border-[#C67D4E] text-white'
                        : 'bg-[#FAFBF9] border-[#DCE5D8] text-[#4B5E51]'
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Saved Delivery Addresses */}
          <div className="rounded-2xl bg-white border border-[#DFEAD9] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#4A7C59]" />
              <h2 className="font-display text-xl font-semibold text-[#1D3124]">Saved Addresses</h2>
            </div>

            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="flex items-center justify-between rounded-xl bg-[#F7FAF5] border border-[#E4EDE1] px-4 py-3 text-sm"
              >
                <div>
                  <span className="font-semibold text-[#1D3124]">{addr.label}: </span>
                  <span className="text-[#4D6153]">
                    {addr.street}, {addr.city}, {addr.state} {addr.zipCode}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAddresses((prev) => prev.filter((x) => x.id !== addr.id))}
                  aria-label="Remove address"
                  className="text-[#8D9D91] hover:text-red-600 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2">
              <input
                type="text"
                value={newStreet}
                onChange={(e) => setNewStreet(e.target.value)}
                placeholder="Street address"
                className="sm:col-span-2 rounded-xl border border-[#DCE5D8] bg-[#FAFBF9] px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={newCity}
                onChange={(e) => setNewCity(e.target.value)}
                placeholder="City"
                className="rounded-xl border border-[#DCE5D8] bg-[#FAFBF9] px-3 py-2 text-xs"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newZip}
                  onChange={(e) => setNewZip(e.target.value)}
                  placeholder="ZIP"
                  className="w-full rounded-xl border border-[#DCE5D8] bg-[#FAFBF9] px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddAddress}
                  className="shrink-0 rounded-xl bg-[#EEF5EA] px-3 py-2 text-xs font-semibold text-[#2E523A]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4A7C59] to-[#74A656] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:opacity-95"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </form>

        {/* User-Specific Saved Favorites */}
        <section className="mt-10 space-y-6">
          <div className="rounded-2xl bg-white border border-[#DFEAD9] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-[#D97A54]" />
                <h2 className="font-display text-xl font-semibold text-[#1D3124]">
                  {user.name.split(' ')[0]}&apos;s Favorite Salads ({favSalads.length})
                </h2>
              </div>
              <Link to="/menu" className="text-xs font-semibold text-[#4A7C59] hover:underline">
                Browse Menu →
              </Link>
            </div>

            {favSalads.length === 0 ? (
              <p className="text-sm text-[#607465]">
                No favorite menu salads yet. Tap the heart icon on any salad to save it to your personal account.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {favSalads.map((salad) => (
                  <SaladCard key={salad.id} salad={salad} />
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white border border-[#DFEAD9] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="font-display text-xl font-semibold text-[#1D3124]">
                Saved Custom Bowls ({customFavs.length})
              </h2>
              <Link to="/builder" className="text-xs font-semibold text-[#4A7C59] hover:underline">
                Build Your Own Salad →
              </Link>
            </div>

            {customFavs.length === 0 ? (
              <p className="text-sm text-[#607465]">
                No saved custom bowls yet. Create a bowl in Build Your Own Salad and click Save as Favorite.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {customFavs.map((bowl) => (
                  <div
                    key={bowl.id}
                    className="rounded-xl bg-[#F7FAF5] border border-[#E4EDE1] p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-[#1D3124]">{bowl.name}</span>
                      <span className="font-mono text-xs font-semibold text-[#4A7C59]">
                        ${bowl.totalPrice.toFixed(2)}
                      </span>
                    </div>
                    <p className="text-xs text-[#607465] line-clamp-2">
                      {bowl.ingredientNames.join(', ')}
                    </p>
                    <span className="block font-mono text-[11px] text-[#54685A]">
                      {bowl.totalCalories} cal · {bowl.totalProtein}g protein · {bowl.size}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
