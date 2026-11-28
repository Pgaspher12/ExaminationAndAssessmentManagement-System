export const modules = [
  { group:'Administration', items:[
    ['users','User Accounts','Manage system users and roles'],
    ['staff','Staff','Teaching and non-teaching staff'],
    ['students','Students','Student admission and class placement'],
    ['classes','Classes','Classes, streams and class teachers'],
    ['subjects','Subjects','Subject catalogue'],
    ['terms','Academic Terms','Academic years and terms'],
    ['grading_scales','Grading Scales','Institution grading bands'],
  ]},
  { group:'Examinations', items:[
    ['exams','Examinations','Exam sessions and status'],
    ['exam_papers','Exam Papers','Subject papers by class and exam'],
    ['exam_timetable','Examination Timetable','Dates, times, venues and invigilators'],
    ['marks','Marks Entry','Scores and student absence'],
    ['malpractice_cases','Malpractice Cases','Reported examination offences'],
  ]},
  { group:'Results & Reports', items:[
    ['subject_results','Subject Results','Exam subject results'],
    ['term_results','Term Results','Overall term performance'],
    ['report_cards','Report Cards','Comments and publication status'],
    ['audit_log','Audit Log','Recent system activity (read only)'],
  ]},
]

export const fields = {
 users:[['username','Username'],['password_hash','Password (plain text on entry)'],['full_name','Full name'],['role','Role','select',['Administrator','Head Teacher','Director of Studies','Subject Teacher','Class Teacher']],['linked_id','Linked staff ID','number'],['is_active','Active','select',[['1','Yes'],['0','No']]]],
 staff:[['staff_no','Staff number'],['first_name','First name'],['last_name','Last name'],['gender','Gender','select',['Male','Female']],['phone','Phone'],['email','Email','email'],['staff_type','Staff type','select',['Teaching','Non-Teaching','Administration']],['status','Status','select',['Active','On Leave','Suspended','Exited']]],
 students:[['admission_no','Admission number'],['first_name','First name'],['last_name','Last name'],['date_of_birth','Date of birth','date'],['gender','Gender','select',['Male','Female']],['school_level','School level','select',['Nursery','Primary','Secondary']],['class_id','Class ID','number'],['status','Status','select',['Active','Transferred','Graduated','Withdrawn']]],
 classes:[['class_name','Class name'],['stream','Stream'],['school_level','School level','select',['Nursery','Primary','Secondary']],['class_teacher_id','Class teacher staff ID','number'],['capacity','Capacity','number']],
 subjects:[['subject_code','Subject code'],['subject_name','Subject name'],['school_level','School level','select',['Nursery','Primary','Secondary']],['is_core','Core subject','select',[['1','Yes'],['0','No']]]],
 terms:[['academic_year','Academic year'],['term_name','Term','select',['Term 1','Term 2','Term 3']],['start_date','Start date','date'],['end_date','End date','date'],['is_current','Current term','select',[['1','Yes'],['0','No']]]],
 grading_scales:[['school_level','School level','select',['Nursery','Primary','Secondary']],['grade_symbol','Grade'],['lower_mark','Lower mark','number'],['upper_mark','Upper mark','number'],['grade_points','Grade points','number'],['comment','Comment']],
 exams:[['exam_name','Exam name'],['exam_type','Exam type','select',['Continuous Assessment','Beginning of Term','Mid Term','End of Term','Mock','National']],['term_id','Term ID','number'],['start_date','Start date','date'],['end_date','End date','date'],['weight_percent','Weight (%)','number'],['status','Status','select',['Planned','Ongoing','Marking','Published','Archived']]],
 exam_papers:[['exam_id','Exam ID','number'],['subject_id','Subject ID','number'],['class_id','Class ID','number'],['paper_no','Paper number'],['max_marks','Maximum marks','number'],['pass_mark','Pass mark','number'],['setter_id','Setter staff ID','number']],
 exam_timetable:[['paper_id','Exam paper ID','number'],['exam_date','Exam date','date'],['start_time','Start time','time'],['end_time','End time','time'],['venue','Venue'],['invigilator_id','Invigilator staff ID','number']],
 marks:[['student_id','Student ID','number'],['paper_id','Exam paper ID','number'],['score','Score','number'],['grade_id','Grade ID','number'],['is_absent','Absent','select',[['0','No'],['1','Yes']]]],
 subject_results:[['student_id','Student ID','number'],['subject_id','Subject ID','number'],['exam_id','Exam ID','number'],['total_score','Total score','number'],['grade_id','Grade ID','number'],['subject_position','Subject position','number'],['teacher_comment','Teacher comment']],
 term_results:[['student_id','Student ID','number'],['term_id','Term ID','number'],['class_id','Class ID','number'],['total_marks','Total marks','number'],['average_mark','Average mark','number'],['aggregate','Aggregate','number'],['division','Division'],['class_position','Class position','number'],['class_size','Class size','number']],
 report_cards:[['student_id','Student ID','number'],['term_id','Term ID','number'],['class_teacher_comment','Class teacher comment','textarea'],['head_teacher_comment','Head teacher comment','textarea'],['next_term_begins','Next term begins','date'],['issued_date','Issued date','date'],['is_published','Published','select',[['0','No'],['1','Yes']]]],
 malpractice_cases:[['student_id','Student ID','number'],['paper_id','Exam paper ID','number'],['offence','Offence','textarea'],['reported_by','Reported by staff ID','number'],['penalty','Penalty','textarea'],['case_date','Case date','date']],
}
