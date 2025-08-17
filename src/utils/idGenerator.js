const crypto = require('crypto');

class IDGenerator {
  // Generate unique portal IDs with prefixes
  static generatePortalID(prefix, length = 8) {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = crypto.randomBytes(length).toString('hex').toUpperCase().substring(0, length);
    return `${prefix}-${timestamp}-${random}`;
  }

  // Generate user IDs for different portal types
  static generateUserID(userType, sequenceNumber = null) {
    const prefixes = {
      'HOD-SS': 'HSS',
      'HOD-BD': 'HBD', 
      'TL': 'TL',
      'SSE': 'SSE',
      'BDM': 'BDM',
      'BDE': 'BDE',
      'CP': 'CP',
      'CPR': 'CPR',
      'SP': 'SP',
      'SPR': 'SPR',
      'STUDENT': 'STU'
    };

    const prefix = prefixes[userType] || 'USR';
    const sequence = sequenceNumber ? sequenceNumber.toString().padStart(4, '0') : 
                    Math.floor(Math.random() * 9999).toString().padStart(4, '0');
    const year = new Date().getFullYear().toString().substr(-2);
    
    return `${prefix}${year}${sequence}`;
  }

  // Generate portal instance IDs (for multi-partner future)
  static generatePortalInstanceID(portalType) {
    const prefixes = {
      'BD_PORTAL': 'BDP',
      'CP_PORTAL': 'CPP',
      'SSE_PORTAL': 'SSEP',
      'TL_PORTAL': 'TLP',
      'HOD_PORTAL': 'HODP',
      'SP_PORTAL': 'SPP',
      'STUDENT_PORTAL': 'STUP'
    };
    
    return this.generatePortalID(prefixes[portalType] || 'POR');
  }

  // Generate organization IDs
  static generateOrganizationID(orgType) {
    const prefixes = {
      'VEPL': 'VEPL',
      'CHANNEL_PARTNER': 'CP',
      'SERVICE_PROVIDER': 'SP',
      'UNIVERSITY': 'UNI',
      'LENDER': 'LND',
      'VENDOR': 'VND'
    };
    
    return this.generatePortalID(prefixes[orgType] || 'ORG');
  }

  // Generate session/transaction IDs
  static generateSessionID(context = 'SES') {
    return this.generatePortalID(context, 16);
  }

  // Generate unique reference numbers for different entities
  static generateReferenceNumber(entityType) {
    const prefixes = {
      'LEAD': 'LED',
      'APPLICATION': 'APP',
      'DOCUMENT': 'DOC',
      'ASSIGNMENT': 'ASG',
      'CALL': 'CALL',
      'REMINDER': 'REM',
      'JOURNEY': 'JRN'
    };
    
    const prefix = prefixes[entityType] || 'REF';
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    
    return `${prefix}-${timestamp}-${random}`;
  }

  // Validate ID format
  static validateIDFormat(id, expectedPrefix) {
    if (!id || typeof id !== 'string') return false;
    
    if (expectedPrefix) {
      return id.startsWith(expectedPrefix + '-');
    }
    
    // General validation for our ID format: PREFIX-TIMESTAMP-RANDOM
    const pattern = /^[A-Z]{2,5}-[A-Z0-9]+-[A-Z0-9]+$/;
    return pattern.test(id);
  }

  // Extract metadata from ID
  static extractIDMetadata(id) {
    const parts = id.split('-');
    if (parts.length < 3) return null;
    
    return {
      prefix: parts[0],
      timestamp: parts[1],
      random: parts[2],
      generated: new Date(parseInt(parts[1], 36))
    };
  }

  // Generate portal access keys (for future API access)
  static generatePortalAccessKey(portalType, organizationId) {
    const keyLength = 32;
    const key = crypto.randomBytes(keyLength).toString('hex');
    const prefix = portalType.substring(0, 3).toUpperCase();
    
    return `${prefix}_${organizationId}_${key}`;
  }

  // Generate multi-tenant instance IDs
  static generateTenantID(clientName) {
    const sanitized = clientName.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    const short = sanitized.substring(0, 6);
    const random = crypto.randomBytes(4).toString('hex').toUpperCase();
    
    return `TNT-${short}-${random}`;
  }
}

module.exports = IDGenerator;