const { sendButtons, sendText } = require('../whatsapp.utils');
const { translateText } = require('../../services/translate.service');
const { LANGUAGE_MAP } = require('./LANGUAGE_SELECT.state');
const authController = require('../../controllers/auth.controller');
const pool = require('../../db/pool');

const handle = async (input, session) => {
  const trimmed = input.trim().toLowerCase();
  
  if (trimmed === 'confirm' || trimmed === 'yes' || trimmed === 'submit') {
    try {
      // Save all data to database
      const role = session.data.selectedRole;
      const phone = session.phone;
      
      if (role === 'partner') {
        // Save partner profile with all collected data
        const profileData = {
          full_name: session.data.full_name,
          email: session.data.email,
          password: session.data.password,
          phone: phone,
          region: session.data.region || session.data.preferredCity?.state || 'Not specified',
          city: session.data.city || session.data.preferredCity?.name || 'Not specified',
          languages: session.data.languages || ['en'],
          puja_capabilities: session.data.selectedPuja ? [session.data.pujaTitle] : ['General'],
          experience_years: session.data.experience_years || 0,
          temple_affiliation: session.data.temple_affiliation || 'Independent',
          preferred_language: session.data.selectedLanguage || 'en-IN',
          availability_type: session.data.availabilityType || 'part_time',
          available_days: session.data.availableDays || [],
          service_type: session.data.serviceType || 'in_person',
          service_city: session.data.preferredCity?.name || session.data.customCity || 'Not specified',
          service_radius: session.data.serviceRadius || 10,
          samagri_items: session.data.samagriItems || [],
          scheduling_type: session.data.schedulingType || 'advance',
          selected_day: session.data.selectedDay,
          selected_time: session.data.selectedTime
        };
        
        // Create user account first
        const req = {
          body: {
            full_name: profileData.full_name,
            email: profileData.email,
            password: profileData.password,
            role: 'partner'
          }
        };
        
        let statusCode = null;
        let responseData = null;
        
        const res = {
          status: (code) => { statusCode = code; return res; },
          json: (data) => { responseData = data; return res; },
          cookie: () => {}
        };
        
        await authController.signup(req, res);
        
        let userId;
        if (statusCode === 201) {
          const uRes = await pool.query('SELECT id FROM users WHERE email = $1', [profileData.email]);
          userId = uRes.rows[0]?.id;
        } else if (responseData?.message?.includes('already exists')) {
          const uRes = await pool.query('SELECT id FROM users WHERE email = $1', [profileData.email]);
          userId = uRes.rows[0]?.id;
        }
        
        if (userId) {
          // Save extended partner profile
          await pool.query(
            `INSERT INTO partner_profiles 
             (user_id, phone, region, city, languages, puja_capabilities, experience_years, 
              temple_affiliation, preferred_language, is_onboarded, availability_type, 
              available_days, service_type, service_city, service_radius, samagri_items,
              scheduling_preferences, puja_specializations)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true, $10, $11, $12, $13, $14, $15, $16, $17)
             ON CONFLICT (user_id) DO UPDATE SET
             region = $3, city = $4, languages = $5, puja_capabilities = $6, experience_years = $7,
             temple_affiliation = $8, preferred_language = $9, is_onboarded = true, availability_type = $10,
             available_days = $11, service_type = $12, service_city = $13, service_radius = $14,
             samagri_items = $15, scheduling_preferences = $16, puja_specializations = $17`,
            [
              userId, profileData.phone, profileData.region, profileData.city,
              profileData.languages, profileData.puja_capabilities, profileData.experience_years,
              profileData.temple_affiliation, profileData.preferred_language, profileData.availability_type,
              profileData.available_days, profileData.service_type, profileData.service_city,
              profileData.service_radius, JSON.stringify(profileData.samagri_items),
              JSON.stringify({
                type: profileData.scheduling_type,
                preferred_day: profileData.selected_day,
                preferred_time: profileData.selected_time
              }),
              JSON.stringify([session.data.pujaTitle])
            ]
          );
        }
      } else {
        // Save customer profile
        const customerData = {
          full_name: session.data.full_name,
          email: session.data.email,
          password: session.data.password,
          phone: phone,
          city: session.data.city || session.data.preferredCity?.name || 'Not specified',
          preferred_language: session.data.selectedLanguage || 'en-IN',
          preferred_puja: session.data.pujaTitle || 'General',
          service_type: session.data.serviceType || 'in_person',
          service_city: session.data.preferredCity?.name || session.data.customCity || 'Not specified',
          scheduling_preferences: {
            type: session.data.schedulingType,
            preferred_day: session.data.selectedDay,
            preferred_time: session.data.selectedTime
          }
        };
        
        // Create user account
        const req = {
          body: {
            full_name: customerData.full_name,
            email: customerData.email,
            password: customerData.password,
            role: 'customer'
          }
        };
        
        let statusCode = null;
        let responseData = null;
        
        const res = {
          status: (code) => { statusCode = code; return res; },
          json: (data) => { responseData = data; return res; },
          cookie: () => {}
        };
        
        await authController.signup(req, res);
        
        let userId;
        if (statusCode === 201) {
          const uRes = await pool.query('SELECT id FROM users WHERE email = $1', [customerData.email]);
          userId = uRes.rows[0]?.id;
        } else if (responseData?.message?.includes('already exists')) {
          const uRes = await pool.query('SELECT id FROM users WHERE email = $1', [customerData.email]);
          userId = uRes.rows[0]?.id;
        }
        
        if (userId) {
          // Save customer profile
          await pool.query(
            `INSERT INTO customer_profiles 
             (user_id, phone, city, preferred_language, is_onboarded, preferred_puja,
              service_preferences, scheduling_preferences)
             VALUES ($1, $2, $3, $4, true, $5, $6, $7)
             ON CONFLICT (user_id) DO UPDATE SET
             city = $3, preferred_language = $4, is_onboarded = true, preferred_puja = $5,
             service_preferences = $6, scheduling_preferences = $7`,
            [
              userId, customerData.phone, customerData.city, customerData.preferred_language,
              customerData.preferred_puja,
              JSON.stringify({
                type: customerData.service_type,
                city: customerData.service_city
              }),
              JSON.stringify(customerData.scheduling_preferences)
            ]
          );
        }
      }
      
      return {
        nextState: 'COMPLETED',
        sessionUpdates: { profileComplete: true }
      };
      
    } catch (error) {
      console.error('Final Review Error:', error);
      throw new Error(`Failed to save profile: ${error.message}`);
    }
  } else if (trimmed === 'edit' || trimmed === 'modify') {
    // Go back to specific step for editing
    return {
      nextState: 'PUJA_SELECTION',
      sessionUpdates: { editingMode: true }
    };
  } else if (trimmed === 'restart') {
    // Start over
    return {
      nextState: 'GREETING',
      sessionUpdates: {}
    };
  }
  
  // Invalid input - re-prompt
  return {
    nextState: 'FINAL_REVIEW',
    sessionUpdates: { invalidReviewAttempt: true }
  };
};

const prompt = async (phone, session) => {
  const lang = session.data?.selectedLanguage || 'en-IN';
  const role = session.data?.selectedRole;
  
  // Build summary of all collected data
  let summary = `📋 **${role === 'partner' ? 'Partner' : 'Customer'} Profile Summary**\n\n`;
  
  // Basic info
  summary += `👤 **Basic Information**\n`;
  summary += `• Name: ${session.data.full_name || 'Not provided'}\n`;
  summary += `• Email: ${session.data.email || 'Not provided'}\n`;
  summary += `• Language: ${LANGUAGE_MAP[session.data.selectedLanguage] || 'English'}\n\n`;
  
  // Puja information
  if (session.data.pujaTitle) {
    summary += `🔱 **Puja Details**\n`;
    summary += `• Selected Puja: ${session.data.pujaTitle}\n\n`;
  }
  
  // Partner specific information
  if (role === 'partner') {
    summary += `🕐 **Availability**\n`;
    summary += `• Type: ${session.data.availabilityType || 'Not specified'}\n`;
    if (session.data.availableDays && session.data.availableDays.length > 0) {
      summary += `• Days: ${session.data.availableDays.join(', ')}\n`;
    }
    summary += `\n`;
    
    summary += `📍 **Service Area**\n`;
    summary += `• Type: ${session.data.serviceType || 'Not specified'}\n`;
    if (session.data.preferredCity) {
      summary += `• City: ${session.data.preferredCity.name}\n`;
    }
    if (session.data.serviceRadius !== undefined) {
      summary += `• Radius: ${session.data.serviceRadius === 0 ? 'City only' : `${session.data.serviceRadius} km`}\n`;
    }
    summary += `\n`;
    
    summary += `🪷 **Samagri Setup**\n`;
    summary += `• Type: ${session.data.samagriSetup || 'Basic'}\n`;
    if (session.data.samagriItems && session.data.samagriItems.length > 0) {
      summary += `• Items: ${session.data.samagriItems.slice(0, 3).map(item => item.name).join(', ')}${session.data.samagriItems.length > 3 ? '...' : ''}\n`;
    }
    summary += `\n`;
  }
  
  // Customer specific information
  if (role === 'customer') {
    summary += `📅 **Scheduling Preferences**\n`;
    summary += `• Type: ${session.data.schedulingType || 'Not specified'}\n`;
    if (session.data.selectedDay) {
      summary += `• Day: ${session.data.selectedDay}\n`;
    }
    if (session.data.selectedTime) {
      summary += `• Time: ${session.data.selectedTime}\n`;
    }
    summary += `\n`;
    
    summary += `📍 **Service Preferences**\n`;
    summary += `• Type: ${session.data.serviceType || 'Not specified'}\n`;
    if (session.data.preferredCity) {
      summary += `• City: ${session.data.preferredCity.name}\n`;
    }
    summary += `\n`;
  }
  
  summary += `Please review your profile details carefully.\n\n`;
  summary += `**Options:**\n`;
  summary += `• Type "confirm" to submit your profile\n`;
  summary += `• Type "edit" to modify any information\n`;
  summary += `• Type "restart" to start over`;
  
  // Translate if not English
  let translatedSummary = summary;
  if (lang !== 'en-IN') {
    try {
      translatedSummary = await translateText(summary, lang, 'en-IN');
    } catch (err) {
      console.error('[FINAL_REVIEW] Translation error, falling back to English:', err.message);
    }
  }
  
  if (session.data?.invalidReviewAttempt) {
    translatedSummary = '⚠️ Please choose a valid option:\n\n' + translatedSummary;
  }
  
  await sendText(phone, translatedSummary);
};

module.exports = { handle, prompt };
